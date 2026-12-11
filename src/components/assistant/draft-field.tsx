import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { InfoRow, Tag } from '@/components-remake';
import { ASSISTANT_FIELD_LABEL, ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE, NEEDS_CHECK_LABEL } from '@/config/assistant';
import { cn } from '@/utils/cn';
import { formatDraftValue, safeAppPath } from '@/utils/assistant';
import type { AssistantDraftField } from '@/types';

interface Props {
  field: AssistantDraftField;
  requestType?: string | null;
  /** Nhãn riêng của loại thẻ, thắng nhãn chung */
  kindLabels?: Record<string, string>;
  /** Nhãn thay hẳn (trường trong nhóm dòng định khoản) */
  label?: string;
  /** Trợ lý suy ra giá trị này: tô nổi bật, người dùng kiểm trước khi xác nhận */
  needsCheck?: boolean;
  onNavigate?: () => void;
}

export function DraftFieldRow({ field, requestType, kindLabels, label: labelOverride, needsCheck, onNavigate }: Props) {
  const label =
    labelOverride ?? ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE[requestType ?? '']?.[field.key] ?? kindLabels?.[field.key] ?? ASSISTANT_FIELD_LABEL[field.key] ?? field.key;
  const path = field.kind === 'link' ? safeAppPath(field.value ?? '') : '';
  return (
    <InfoRow label={label} className={cn('tabular-nums', needsCheck && '-mx-2 rounded-control bg-amber-50 px-2 py-1 ring-1 ring-amber-200')}>
      {path ? (
        <Link href={path} onClick={onNavigate} className="-my-3 inline-flex min-h-11 items-center gap-1 font-medium text-primary md:my-0 md:min-h-0 md:hover:underline">
          Mở để xem
          <ArrowRight size={14} aria-hidden />
        </Link>
      ) : (
        <span className={cn('whitespace-pre-wrap', field.kind === 'money' && 'block text-right')}>{formatDraftValue(field)}</span>
      )}
      {needsCheck && <Tag tone="amber" className="ml-2 align-middle">{NEEDS_CHECK_LABEL}</Tag>}
    </InfoRow>
  );
}
