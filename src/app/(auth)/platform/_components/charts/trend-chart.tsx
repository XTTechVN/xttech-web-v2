// Đường số lượng theo tháng; điểm cuối được đánh dấu
export function TrendChart({ data, label }: { data: { label: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const points = data.map((d, i) => ({ x: ((i + 0.5) / data.length) * 400, y: 130 - (d.count / max) * 110 }));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const last = points[points.length - 1];

  return (
    <figure aria-label={`${label}: ${data.map((d) => `${d.label} ${d.count}`).join(', ')}`}>
      <div className="relative text-primary">
        <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="h-40 w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pf-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".25" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="pf-reveal" d={`${line} L${last.x} 140 L${points[0].x} 140Z`} fill="url(#pf-area)" />
          <path className="pf-draw" pathLength={1} d={line} fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
        <span className="pf-reveal absolute size-3 -translate-1/2 rounded-full border-2 border-primary bg-white" style={{ left: `${last.x / 4}%`, top: `${(last.y / 140) * 100}%` }} />
      </div>
      <figcaption className="mt-1 grid text-center text-xs text-slate-500" style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
        {data.map((d) => (
          <span key={d.label}>
            {d.label} · <span className="font-medium tabular-nums text-slate-700">{d.count}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
