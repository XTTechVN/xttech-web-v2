'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import {
  ASSISTANT_DRAFT_FALLBACK,
  ASSISTANT_DRAFT_KIND_MAP,
  ASSISTANT_DRAFT_STATUS_MAP,
  ASSISTANT_REJECT_LABEL,
  ASSISTANT_WARNING_FALLBACK,
  ASSISTANT_WARNING_MAP,
  DANGER_WARNING_CODES,
} from '@/config/assistant';
import { APEX_CONTINUATION_NOTE, APEX_CONTINUE_LABEL } from '@/config/assistant';
import { wasContinued } from '@/utils/apex-continuation';
import { cn } from '@/utils/cn';
import { formatCountdown, safeAppPath } from '@/utils/assistant';
import { withHighlight } from '@/utils/highlight-row';
import type { AssistantDraftAction, AssistantDraftActionState } from '@/hooks/use-assistant-drafts';
import type { AssistantDraft } from '@/types';
import { DraftBody } from './draft-body';

interface Props {
  draft: AssistantDraft;
  action?: AssistantDraftActionState;
  onAction: (draftId: string, action: AssistantDraftAction) => void;
  onNavigate: () => void;
  /** Gửi việc làm tiếp của thẻ tạo dự án (chỉ khi chưa gửi) */
  onContinue?: (draft: AssistantDraft) => void;
}

/** Số giây còn lại của bản nháp; chỉ chạy đồng hồ khi nháp còn chờ */
function useSecondsLeft(expiresAt: string, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000));
}

export function DraftCard({ draft, action, onAction, onNavigate, onContinue }: Props) {
  const secondsLeft = useSecondsLeft(draft.expiresAt, draft.status === 'pending');
  const status = draft.status === 'pending' && secondsLeft === 0 ? 'expired' : draft.status;
  const kind = ASSISTANT_DRAFT_KIND_MAP[draft.kind] ?? ASSISTANT_DRAFT_FALLBACK;
  const view = ASSISTANT_DRAFT_STATUS_MAP[status];
  const isReject = draft.fields.some((f) => f.key === 'decision' && f.value === 'rejected');
  const requestType = draft.fields.find((f) => f.key === 'requestType')?.value;
  const confirmLabel = isReject ? ASSISTANT_REJECT_LABEL : kind.confirmLabel;
  const pending = action?.pending ?? null;
  const errorText = action?.error || draft.error?.message || '';
  // Kèm `?highlight=` để màn danh sách bôi vàng đúng dòng vừa tạo / sửa
  const resultPath = draft.result ? withHighlight(safeAppPath(draft.result.path), draft.result) : '';
  const linkPath = status === 'confirmed' ? resultPath : status === 'unknown' ? kind.listPath : '';

  return (
    <article className="rounded-block border border-slate-200/80 bg-white p-3" aria-label={kind.title}>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold text-slate-900">{kind.title}</h3>
        <Tag tone={view.tone}>{view.label}</Tag>
      </header>

      <DraftBody draft={draft} requestType={requestType} onNavigate={onNavigate} />

      {status === 'pending' && draft.warnings.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 rounded-control bg-amber-50 p-2 text-xs text-amber-800">
          {draft.warnings.map((warning) => (
            <li key={warning.code} className={cn('flex gap-1.5', kind.danger && DANGER_WARNING_CODES.includes(warning.code) && 'font-semibold text-red-700')}>
              <AlertTriangle size={14} className="mt-px flex-none" aria-hidden />
              {kind.warnings?.[warning.code] ?? ASSISTANT_WARNING_MAP[warning.code] ?? ASSISTANT_WARNING_FALLBACK}
            </li>
          ))}
        </ul>
      )}

      {draft.continuation && status === 'pending' && <p className="mt-3 text-xs text-slate-600">{APEX_CONTINUATION_NOTE[draft.continuation]}</p>}

      {errorText && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {errorText}
        </p>
      )}
      {status === 'confirmed' && <p className="mt-3 text-sm text-emerald-700">{kind.done}</p>}
      {view.note && !errorText && <p className="mt-3 text-xs text-slate-500">{view.note}</p>}

      {status === 'pending' && (
        <>
          <p className="mt-3 text-xs text-slate-500">
            Hết hạn sau <span className="font-medium tabular-nums">{formatCountdown(secondsLeft)}</span>. Muốn sửa nội dung, hãy nhắn cho trợ lý.
          </p>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            {draft._can.cancel && (
              <Button variant="outline" loading={pending === 'cancel'} disabled={!!pending} onClick={() => onAction(draft.id, 'cancel')}>
                Hủy nháp
              </Button>
            )}
            {draft._can.confirm && (
              <Button
                variant={isReject || kind.danger ? 'danger' : 'primary'}
                loading={pending === 'confirm'}
                disabled={!!pending}
                onClick={() => onAction(draft.id, 'confirm')}
              >
                {confirmLabel}
              </Button>
            )}
          </div>
        </>
      )}

      {(status === 'executing' || status === 'unknown') && (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="outline" loading={pending === 'refresh'} onClick={() => onAction(draft.id, 'refresh')}>
            Kiểm tra lại
          </Button>
          <Button disabled>{confirmLabel}</Button>
        </div>
      )}

      {status === 'confirmed' && draft.continuation && onContinue && !wasContinued(draft.id) && (
        <div className="mt-2 flex justify-end">
          <Button variant="outline" onClick={() => onContinue(draft)}>
            {APEX_CONTINUE_LABEL[draft.continuation]}
          </Button>
        </div>
      )}

      {linkPath && (
        <Link
          href={linkPath}
          onClick={onNavigate}
          className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary md:min-h-8 md:hover:underline"
        >
          {kind.linkLabel}
          <ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </article>
  );
}
