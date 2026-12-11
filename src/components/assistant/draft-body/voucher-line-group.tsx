import { Tag, type TagTone } from '@/components-remake';
import { LINE_CHANGE_LABEL, VOUCHER_LINE_FIELD_LABEL, VOUCHER_LINE_TITLE } from '@/config/assistant';
import { cn } from '@/utils/cn';
import { formatDraftValue, type DraftFieldBlock } from '@/utils/assistant';
import { DraftFieldRow } from '../draft-field';
import { VoucherChangeRow } from './voucher-change-row';

interface Props {
  block: Extract<DraftFieldBlock, { type: 'line' }>;
  needsCheck: Set<string>;
}

const CHANGE_TONE: Record<NonNullable<Props['block']['change']>, TagTone> = { added: 'green', removed: 'red', edited: 'blue' };

/**
 * Một dòng định khoản: loại dòng ở tiêu đề, bên dưới là diễn giải, tài khoản Nợ / Có, số tiền.
 * Thẻ sửa phiếu: dòng mới thêm, dòng bị xóa (mờ, gạch ngang), hoặc dòng sửa (trường đổi hiện cũ → mới, trường giữ nguyên hiện bình thường).
 */
export function VoucherLineGroup({ block, needsCheck }: Props) {
  const kind = block.fields.find((f) => f.suffix === 'Kind');
  // Loại dòng nằm ở tiêu đề; chỉ thành hàng riêng khi bị đổi
  const rows = block.fields.filter((f) => f.suffix !== 'Kind' || f.previous);
  const removed = block.change === 'removed';
  return (
    <section
      aria-label={`${VOUCHER_LINE_TITLE} ${block.number}`}
      className={cn('rounded-control bg-slate-50 p-2', block.change === 'edited' && 'ring-1 ring-primary/20', removed && 'opacity-60')}
    >
      <h4 className="mb-2 flex flex-wrap items-center gap-2 font-heading text-xs font-semibold text-primary">
        {VOUCHER_LINE_TITLE} {block.number}
        {kind?.field.value && <Tag tone={kind.field.value === 'vat' ? 'blue' : 'teal'}>{formatDraftValue(kind.field)}</Tag>}
        {block.change && <Tag tone={CHANGE_TONE[block.change]}>{LINE_CHANGE_LABEL[block.change]}</Tag>}
      </h4>
      <div className={cn('flex flex-col gap-2', removed && '[&_dd]:line-through')}>
        {rows.map(({ suffix, field, previous }) => (
          <dl key={field.key}>
            {previous ? (
              <VoucherChangeRow field={field} previous={previous} label={VOUCHER_LINE_FIELD_LABEL[suffix]} needsCheck={needsCheck.has(field.key)} />
            ) : (
              <DraftFieldRow field={field} label={VOUCHER_LINE_FIELD_LABEL[suffix]} needsCheck={needsCheck.has(field.key)} />
            )}
          </dl>
        ))}
      </div>
    </section>
  );
}
