import { cn } from '@/utils/cn';
import { num } from '../utils/format';

/** Chênh lệch giữa số đếm và tồn hệ thống; null khi chưa nhập */
export function StockCountDiff({ diff, unit }: { diff: number | null; unit?: string }) {
  if (diff == null) return <span className="text-slate-400">–</span>;
  return (
    <span className={cn('font-semibold tabular-nums', diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-600' : 'text-slate-500')}>
      {diff > 0 && '+'}
      {num(diff)}
      {unit ? ` ${unit}` : ''}
    </span>
  );
}
