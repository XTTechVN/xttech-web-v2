import { cn, formatCurrency } from '@/utils';

interface Props {
  supplierName?: string | null;
  totalAmount: number;
  /** Một hàng (chi tiết đơn); mặc định hai hàng (ô trong bảng) */
  inline?: boolean;
}

/** NCC và tổng tiền chưa thuế của đơn kính */
export function GlassOrderPurchaseSummary({ supplierName, totalAmount, inline }: Props) {
  return (
    <div className={cn('text-xs', inline ? 'flex flex-wrap gap-x-4 gap-y-1' : 'flex flex-col items-end')}>
      <span className={supplierName ? 'text-slate-800' : 'text-slate-400'}>{supplierName || 'Chưa có NCC'}</span>
      {totalAmount > 0 ? (
        <span className="font-mono font-semibold tabular-nums text-slate-900">{formatCurrency(totalAmount)}</span>
      ) : (
        <span className="text-amber-700">Chưa có giá</span>
      )}
    </div>
  );
}
