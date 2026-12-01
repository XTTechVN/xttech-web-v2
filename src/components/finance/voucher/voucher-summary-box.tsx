import { formatCurrency } from '@/utils/currency';
import type { VoucherDetail, VoucherSummary } from '@/types';

/** Số chứng từ, số tiền và diễn giải ở đầu hộp thoại hủy / bỏ ghi sổ */
export function VoucherSummaryBox({ voucher }: { voucher: VoucherSummary | VoucherDetail }) {
  return (
    <div className="space-y-1 rounded-block border border-slate-200/80 bg-slate-50 p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono font-bold text-slate-900">{voucher.voucherNo}</span>
        <span className="font-mono font-bold tabular-nums text-primary">{formatCurrency(voucher.totalAmount)}</span>
      </div>
      <div className="text-slate-600 [overflow-wrap:anywhere]">{voucher.description}</div>
    </div>
  );
}
