import { cn } from '@/utils/cn';

export interface LedgerSummaryItem {
  label: string;
  /** Chuỗi đã định dạng tiền */
  value: string;
  /** Lớp CSS thêm cho khung ô (nền, độ rộng) */
  className?: string;
  /** Lớp CSS màu chữ của nhãn / số */
  labelClassName?: string;
  valueClassName?: string;
}

/** Hàng ô số tổng hợp phía trên sổ sách; số cột đặt qua `className` */
export function LedgerSummary({ items, className }: { items: LedgerSummaryItem[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-3', className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className={cn('min-w-0 rounded-block border border-slate-200/80 bg-white p-3', item.className)}
        >
          <dt className={cn('text-xs text-slate-500', item.labelClassName)}>{item.label}</dt>
          <dd
            className={cn(
              'mt-0.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900 [overflow-wrap:anywhere]',
              item.valueClassName,
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
