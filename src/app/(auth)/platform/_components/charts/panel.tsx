export function Panel({ title, hint, className = '', children }: { title: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`pf-card min-w-0 rounded-block p-4 ${className}`}>
      <h2 className="font-heading text-sm font-semibold text-slate-900">{title}</h2>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
