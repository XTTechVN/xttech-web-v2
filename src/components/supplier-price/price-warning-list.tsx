import { Tag } from '@/components-remake';
import { PRICE_WARNING_MAP } from '@/config';
import type { PriceWarning } from '@/types';
import { cn } from '@/utils/cn';

// Danh sách cảnh báo của một lần tính giá; mức `warning` nổi bật hơn `info`
export function PriceWarningList({ warnings }: { warnings: PriceWarning[] }) {
  if (warnings.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Cảnh báo tính giá">
      {warnings.map((w, i) => {
        const meta = PRICE_WARNING_MAP[w.code];
        const strong = w.severity === 'warning';
        return (
          <li
            key={`${w.code}-${w.itemCode ?? ''}-${i}`}
            className={cn(
              'flex flex-col gap-1 rounded-control border px-3 py-2 text-sm sm:flex-row sm:items-start sm:gap-2',
              strong ? 'border-amber-200 bg-amber-50/70 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-700',
            )}
          >
            <span className="flex-none">
              <Tag tone={meta?.tone ?? 'slate'}>{meta?.label ?? w.code}</Tag>
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {w.itemCode && <span className="mr-1 font-mono text-xs">{w.itemCode}</span>}
              {w.message}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
