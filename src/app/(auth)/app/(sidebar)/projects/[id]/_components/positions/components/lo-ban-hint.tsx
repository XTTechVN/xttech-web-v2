import { cn } from '@/utils';
import { findNearestGoodSize, getLoBanSegment } from '../utils/lo-ban';

/** Tên cung Lỗ Ban của một kích thước thông thủy (đỏ: tốt, đen: xấu như trên thước) */
export function LoBanHint({ sizeMm }: { sizeMm: number }) {
  const segment = getLoBanSegment(sizeMm);
  if (!segment) return null;

  const suggestions = segment.isGood
    ? []
    : [findNearestGoodSize(sizeMm, -1), findNearestGoodSize(sizeMm, 1)].filter(
        (item) => item !== null,
      );

  return (
    <div className="mt-1 text-xs">
      <p className={cn('font-semibold', segment.isGood ? 'text-red-600' : 'text-slate-900')}>
        {segment.name} ({segment.isGood ? 'tốt' : 'xấu'})
      </p>
      {suggestions.length > 0 && (
        <div className="text-slate-500">
          Số đẹp gần nhất:
          {suggestions.map((item) => (
            <span key={item.size} className="block tabular-nums">
              {item.size} mm – {item.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
