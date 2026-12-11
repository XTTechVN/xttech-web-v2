import { MessageSquareQuote } from 'lucide-react';
import { ASSISTANT_FIELD_LABEL } from '@/config/assistant';
import { formatDraftValue } from '@/utils/assistant';
import type { AssistantDraftField } from '@/types';

interface Props {
  field: AssistantDraftField;
  /** Nhãn riêng của loại thẻ, thắng nhãn chung "Lý do" */
  label?: string;
}

/** Lý do hủy phiếu / bỏ ghi sổ: khối nổi bật vì đây là nội dung người dùng phải đọc lại trước khi xác nhận (được lưu vào nhật ký) */
export function VoucherReasonBlock({ field, label }: Props) {
  return (
    <section className="rounded-control border-l-4 border-primary bg-primary/5 p-2.5" aria-label={label ?? ASSISTANT_FIELD_LABEL.reason}>
      <h4 className="mb-1 flex items-center gap-1.5 font-heading text-xs font-semibold text-primary">
        <MessageSquareQuote size={14} aria-hidden />
        {label ?? ASSISTANT_FIELD_LABEL.reason}
      </h4>
      <p className="whitespace-pre-wrap break-words text-sm font-medium text-slate-900">{formatDraftValue(field)}</p>
    </section>
  );
}
