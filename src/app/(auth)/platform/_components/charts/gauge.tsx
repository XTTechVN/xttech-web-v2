import { CountUp } from './count-up';

const ARC = 'M10 60 A50 50 0 0 1 110 60';

export function Gauge({ percent, label, legend }: { percent: number; label: string; legend: [string, number][] }) {
  return (
    <>
      <svg viewBox="0 0 120 68" className="mx-auto w-40" role="img" aria-label={`${percent}% ${label}`}>
        <path d={ARC} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary/10" />
        {percent > 0 && (
          <path d={ARC} fill="none" strokeWidth="10" strokeLinecap="round" className="pf-sweep stroke-primary" pathLength={100} strokeDasharray={`${percent} 100`} />
        )}
        <text x="60" y="55" textAnchor="middle" className="fill-slate-900 text-lg font-semibold">
          <CountUp value={String(percent)} svg />%
        </text>
      </svg>
      <p className="text-center text-xs text-slate-500">{label}</p>
      <dl className="mt-3 flex flex-col gap-1.5 text-xs">
        {legend.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-2">
            <dt className="min-w-0 truncate text-slate-600">{name}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
