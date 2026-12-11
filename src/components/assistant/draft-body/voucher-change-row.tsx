import { ArrowDown, ArrowRight } from 'lucide-react';
import { InfoRow, Tag } from '@/components-remake';
import { ASSISTANT_FIELD_LABEL, CHANGE_ARROW_LABEL, CHANGE_EMPTY_LABEL, CHANGE_REMOVED_LABEL, NEEDS_CHECK_LABEL } from '@/config/assistant';
import { cn } from '@/utils/cn';
import { formatDraftValue, isEmptyField } from '@/utils/assistant';
import type { AssistantDraftField } from '@/types';

interface Props {
  /** Giá trị mới */
  field: AssistantDraftField;
  /** Giá trị cũ */
  previous: AssistantDraftField;
  kindLabels?: Record<string, string>;
  /** Nhãn thay hẳn (trường trong nhóm dòng định khoản) */
  label?: string;
  needsCheck?: boolean;
  /** Khóa nằm trong `changedFields`: tô nổi bật hàng */
  highlight?: boolean;
}

/** Một trường đã đổi của thẻ sửa phiếu: "Nhãn: giá trị cũ (gạch ngang, mờ) → giá trị mới (đậm)" */
export function VoucherChangeRow({ field, previous, kindLabels, label: labelOverride, needsCheck, highlight }: Props) {
  const label = labelOverride ?? kindLabels?.[field.key] ?? ASSISTANT_FIELD_LABEL[field.key] ?? field.key;
  const stacked = Boolean(field.values?.length || previous.values?.length);
  const Arrow = stacked ? ArrowDown : ArrowRight;
  return (
    <InfoRow
      label={label}
      className={cn(
        'tabular-nums',
        highlight && '-mx-2 rounded-control bg-primary/5 px-2 py-1 ring-1 ring-primary/20',
        needsCheck && '-mx-2 rounded-control bg-amber-50 px-2 py-1 ring-1 ring-amber-200',
      )}
    >
      <span className={cn('flex gap-x-1.5 gap-y-0.5', stacked ? 'flex-col' : 'flex-wrap items-baseline', field.kind === 'money' && 'justify-end text-right')}>
        {isEmptyField(previous) ? (
          <span className="text-slate-400 italic">{CHANGE_EMPTY_LABEL}</span>
        ) : (
          <del className="whitespace-pre-wrap text-slate-400 decoration-slate-400">{formatDraftValue(previous)}</del>
        )}
        <Arrow size={12} className="flex-none self-center text-slate-400" aria-hidden />
        <span className="sr-only">{CHANGE_ARROW_LABEL}</span>
        {isEmptyField(field) ? (
          <span className="font-medium text-red-600">{CHANGE_REMOVED_LABEL}</span>
        ) : (
          <strong className="whitespace-pre-wrap font-semibold text-slate-900">{formatDraftValue(field)}</strong>
        )}
      </span>
      {needsCheck && <Tag tone="amber" className="mt-1 block w-fit">{NEEDS_CHECK_LABEL}</Tag>}
    </InfoRow>
  );
}
