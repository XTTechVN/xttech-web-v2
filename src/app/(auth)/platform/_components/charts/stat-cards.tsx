import { CountUp } from './count-up';

export interface Stat {
  label: string;
  value: number;
  unit: string;
  delta?: string;
  trend?: number[];
}

// Đường xu hướng nhỏ trong thẻ; số không đổi thì nằm ngang
function Spark({ data }: { data: number[] }) {
  const min = Math.min(...data);
  const range = Math.max(...data) - min;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 76 + 2},${range ? 21 - ((v - min) / range) * 18 : 12}`).join(' ');
  return (
    <svg viewBox="0 0 80 24" className="h-6 w-20 flex-none text-primary" aria-hidden="true">
      <polyline className="pf-draw" pathLength={1} points={points} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function StatCards({ items }: { items: Stat[] }) {
  return (
    <div className="pf-stagger grid grid-cols-2 gap-3 xl:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="pf-card min-w-0 rounded-block p-3">
          <p className="truncate text-xs text-slate-500">{s.label}</p>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="font-heading text-2xl font-semibold tabular-nums">
              <CountUp value={s.value.toLocaleString('vi-VN')} />
            </span>
            <span className="truncate text-xs text-slate-500">{s.unit}</span>
          </p>
          {(s.delta || s.trend) && (
            <div className="mt-2 flex h-6 items-center justify-between gap-2">
              {s.delta && <span className="min-w-0 truncate rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{s.delta}</span>}
              {s.trend && (
                <span className="ml-auto hidden sm:block">
                  <Spark data={s.trend} />
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
