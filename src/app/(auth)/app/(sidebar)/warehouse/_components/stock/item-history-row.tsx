import { Tag } from '@/components-remake';
import { RECEIPT_REASON_MAP, RECEIPT_TYPE_MAP } from '@/config';
import type { WarehouseItemHistoryRow } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import { RECEIPT_STATUS, fmtDateTime, num } from '../format';

interface Props {
  row: WarehouseItemHistoryRow;
  unit: string;
  onOpen: (receiptId: number) => void;
}

// Một phiếu trong lịch sử của vật tư; bấm để xem chi tiết phiếu
export function ItemHistoryRow({ row, unit, onOpen }: Props) {
  const context = [
    row.projectName && `Dự án: ${row.projectName}`,
    row.productionOrderCode && `Lệnh SX: ${row.productionOrderCode}`,
    row.supplierName && `NCC: ${row.supplierName}`,
  ].filter(Boolean);
  const people = [row.createdByName && `Lập: ${row.createdByName}`, row.approvedByName && `Duyệt: ${row.approvedByName}`].filter(Boolean);

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(row.receiptId)}
        className="flex w-full cursor-pointer items-start gap-3 p-3 text-left transition active:bg-slate-100 md:hover:bg-slate-50"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1 [overflow-wrap:anywhere]">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-slate-900">{row.receiptCode}</span>
            <Tag tone={row.receiptType === 'import' ? 'green' : 'amber'}>{RECEIPT_TYPE_MAP[row.receiptType] ?? row.receiptType}</Tag>
            {row.status !== 'approved' && <Tag tone={RECEIPT_STATUS[row.status]?.tone}>{RECEIPT_STATUS[row.status]?.label ?? row.status}</Tag>}
            {row.offcutCount > 0 && <Tag tone="violet">{`Nhôm thừa: ${num(row.offcutCount)} thanh`}</Tag>}
          </span>
          <span className="text-xs tabular-nums text-slate-500">
            {fmtDateTime(row.occurredAt)} · {RECEIPT_REASON_MAP[row.receiptReason] ?? row.receiptReason}
          </span>
          {context.length > 0 && <span className="text-xs text-slate-700">{context.join(' · ')}</span>}
          {row.systemStock != null && (
            <span className="text-xs tabular-nums text-slate-700">
              Tồn máy {num(row.systemStock)} → thực tế {num(row.systemStock + row.quantity)} {unit}
            </span>
          )}
          {row.note && <span className="text-xs text-slate-500">{row.note}</span>}
          {row.lineNote && <span className="text-xs text-slate-500">Ghi chú dòng: {row.lineNote}</span>}
          {people.length > 0 && <span className="text-xs text-slate-500">{people.join(' · ')}</span>}
        </span>
        <span className="flex flex-none flex-col items-end gap-1 tabular-nums">
          {row.receiptReason === 'value_adjustment' ? (
            <span className="text-sm font-semibold text-slate-900">
              {row.adjustmentAmount == null ? '–' : `${row.adjustmentAmount > 0 ? '+' : ''}${formatCurrency(row.adjustmentAmount)}`}
            </span>
          ) : (
          <span
            className={cn('text-sm font-semibold', row.quantity > 0 ? 'text-emerald-600' : row.quantity < 0 ? 'text-red-600' : 'text-slate-500')}
          >
            {row.quantity > 0 && '+'}
            {num(row.quantity)} {unit}
          </span>
          )}
          {row.balanceAfter != null && <span className="text-xs text-slate-500">Tồn sau: {num(row.balanceAfter)}</span>}
        </span>
      </button>
    </li>
  );
}
