'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { APEX_STUDIO_CLOSED_NOTE, APEX_STUDIO_STATUS_MAP, APEX_STUDIO_UNDO_CONFIRM } from '@/config/assistant';
import { useStudioBridge } from '@/stores/useStudioBridge';
import type { AssistantStudioDesignEntry } from '@/types';
import { applyStudioDesign } from '@/utils/studio-apex';

interface Props {
  entry: AssistantStudioDesignEntry;
  onChange: (entry: AssistantStudioDesignEntry) => void;
}

/** Thiết kế APEX gửi cho cửa đang vẽ: đã áp thì hoàn tác được, bản vẽ đã đổi thì người dùng chọn áp hay bỏ */
export function StudioDesignCard({ entry, onChange }: Props) {
  const { design, status, message } = entry;
  const open = useStudioBridge((s) => !!s.host);
  const [confirming, setConfirming] = useState(false);
  const view = APEX_STUDIO_STATUS_MAP[status];

  const undo = (force: boolean) => {
    const result = useStudioBridge.getState().host?.undo(design.designId, force) ?? 'closed';
    setConfirming(result === 'needs_confirm');
    if (result === 'undone') onChange({ design, status: 'undone' });
    if (result === 'closed') onChange({ design, status: 'closed', message: APEX_STUDIO_CLOSED_NOTE });
  };

  return (
    <article className="w-full rounded-block border border-slate-200/80 bg-white p-3 text-sm" aria-label={view.label}>
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold tabular-nums text-slate-900">{`Bản vẽ đang mở, ${design.width} × ${design.height} mm`}</h3>
        <Tag tone={view.tone}>{view.label}</Tag>
      </header>
      {design.changes.length > 0 && (
        <ul className="list-disc pl-4 text-slate-700">
          {design.changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      )}
      {design.warnings.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 rounded-control bg-amber-50 p-2 text-xs text-amber-800">
          {design.warnings.map((warning) => (
            <li key={warning} className="flex gap-1.5">
              <AlertTriangle size={14} className="mt-px flex-none" aria-hidden />
              {warning}
            </li>
          ))}
        </ul>
      )}
      {message && <p className="mt-2 text-xs text-slate-600">{message}</p>}
      {status === 'applied' && <p className="mt-2 text-xs text-slate-500">Chưa lưu. Xem lại rồi bấm Lưu trong Studio.</p>}

      {status === 'applied' && open && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
          {confirming && <p className="w-full text-xs text-amber-800">{APEX_STUDIO_UNDO_CONFIRM}</p>}
          {confirming && (
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Giữ lại
            </Button>
          )}
          <Button variant="outline" onClick={() => undo(confirming)}>
            {confirming ? 'Vẫn hoàn tác' : 'Hoàn tác'}
          </Button>
        </div>
      )}
      {status === 'mismatch' && open && (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => onChange({ design, status: 'discarded' })}>
            Bỏ
          </Button>
          <Button onClick={() => onChange(applyStudioDesign(design, true))}>Áp vào bản đang vẽ</Button>
        </div>
      )}
    </article>
  );
}
