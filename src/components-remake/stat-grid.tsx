import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface StatItem {
  label: string;
  value: number;
  icon: LucideIcon;
  /** Chênh so với kỳ trước (nếu có); chỉ hiện từ 768px */
  diff?: number;
  /** Giá trị đã định dạng (ví dụ tiền) hiện thay cho `value`; cỡ chữ nhỏ hơn ở điện thoại để không tràn */
  display?: string;
  /** Dòng phụ dưới giá trị */
  hint?: ReactNode;
  /** Có thì cả thẻ bấm được (ví dụ chuyển sang trang chi tiết) */
  onClick?: () => void;
}

// Số cột từ 768px; mặc định theo số thẻ để hàng luôn kín chiều ngang (tối đa 4 cột)
const COLS: Record<number, string> = {
  1: 'md:grid-cols-[repeat(1,minmax(0,1fr))]',
  2: 'md:grid-cols-[repeat(2,minmax(0,1fr))]',
  3: 'md:grid-cols-[repeat(3,minmax(0,1fr))]',
};
const COLS_MAX = 'md:grid-cols-[repeat(4,minmax(0,1fr))]';

interface StatGridProps {
  items: StatItem[];
  diffSuffix?: string;
  /** Số cột từ 768px; bỏ trống thì theo số thẻ (tối đa 4) */
  columns?: 1 | 2 | 3 | 4;
}

/** Thẻ thống kê của các trang danh sách: 2 cột trên điện thoại (thẻ lẻ cuối chiếm cả hàng), từ 768px chia đều theo số thẻ */
export function StatGrid({ items, diffSuffix = 'so với hôm qua', columns }: StatGridProps) {
  return (
    <dl className={cn('grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 md:gap-3', COLS[columns ?? items.length] ?? COLS_MAX)}>
      {items.map(({ label, value, icon: Icon, diff, display, hint, onClick }, i) => (
        <div
          key={label}
          {...(onClick && {
            role: 'button',
            tabIndex: 0,
            onClick,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            },
          })}
          className={cn(
            'flex min-w-0 items-center gap-3 rounded-block border border-slate-200/80 bg-white p-3 md:p-4',
            onClick && 'cursor-pointer outline-none transition active:bg-slate-50 focus-visible:border-primary md:hover:border-primary/40',
            items.length % 2 === 1 && i === items.length - 1 && 'col-span-2 md:col-span-1',
          )}
        >
          <span className="flex size-9 flex-none items-center justify-center rounded-control bg-primary/5 text-primary md:size-10">
            <Icon size={18} />
          </span>
          <div className="min-w-0">
            <dt className="truncate text-xs text-slate-500">{label}</dt>
            <dd className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  'font-heading font-semibold tabular-nums text-slate-900',
                  display === undefined ? 'text-xl md:text-2xl' : 'text-sm [overflow-wrap:anywhere] md:text-xl',
                )}
              >
                {display ?? value}
              </span>
              {!!diff && (
                <span className="hidden text-xs tabular-nums text-slate-500 md:inline">
                  {diff > 0 ? `+${diff}` : diff} {diffSuffix}
                </span>
              )}
            </dd>
            {hint && <dd className="mt-0.5 text-xs text-slate-500">{hint}</dd>}
          </div>
        </div>
      ))}
    </dl>
  );
}
