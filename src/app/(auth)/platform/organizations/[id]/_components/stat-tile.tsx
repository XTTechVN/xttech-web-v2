const TICKS = 40;
const FILL = { primary: 'bg-primary', warn: 'bg-amber-500', danger: 'bg-red-500' };

// Ô số liệu: tên + nút, số lớn kèm mức trần, thanh vạch theo tỷ lệ đã dùng, một dòng ghi chú
export function StatTile({
  label,
  value,
  suffix,
  note,
  ratio,
  tone = 'primary',
  action,
}: {
  label: string;
  value: React.ReactNode;
  suffix?: string;
  note: React.ReactNode;
  /** 0–1; bỏ trống thì không vẽ thanh */
  ratio?: number;
  tone?: 'primary' | 'warn' | 'danger';
  action?: React.ReactNode;
}) {
  const filled = ratio === undefined ? 0 : Math.min(TICKS, Math.max(ratio > 0 ? 1 : 0, Math.round(ratio * TICKS)));
  return (
    <section aria-label={label} className="flex min-w-0 flex-col rounded-block border border-slate-200/80 bg-white p-3 md:p-4">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h2 className="min-w-0 text-xs text-slate-500">{label}</h2>
        {action}
      </div>
      <p className={`mt-1 break-words font-heading text-2xl md:text-3xl font-semibold tabular-nums tracking-tight ${tone === 'danger' ? 'text-red-700' : 'text-slate-900'}`}>
        {value}
        {suffix && <span className="ml-1.5 font-body text-sm font-normal tracking-normal text-slate-500">{suffix}</span>}
      </p>
      {ratio !== undefined && (
        <div className="mt-3 flex h-7 gap-px md:gap-0.5" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => (
            <span key={i} className={`flex-1 rounded-full ${i < filled ? FILL[tone] : 'bg-slate-100'}`} />
          ))}
        </div>
      )}
      <p className="mt-auto pt-2 text-xs tabular-nums text-slate-500">{note}</p>
    </section>
  );
}

export function TileAction({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-my-2 -mr-2 min-h-11 flex-none cursor-pointer rounded-control px-2 text-xs font-medium text-primary hover:bg-slate-50">
      {children}
    </button>
  );
}
