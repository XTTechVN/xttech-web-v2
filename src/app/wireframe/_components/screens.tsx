import { CountUp } from './count-up';
import { KPIS, ALERTS, LISTS, ORG_USAGE, PLAN_BARS, PLAN_ROWS, LEGENDS, type ScreenId } from '../_constants/wireframe.constants';

const BOX = 'wf-card rounded-block';

const Spark = () => (
  <svg viewBox="0 0 80 24" className="h-6 w-20 flex-none text-primary" aria-hidden="true">
    <polyline className="wf-draw" pathLength={1} points="0,20 14,17 26,19 40,11 54,13 66,6 80,3" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

function Kpis({ screen }: { screen: ScreenId }) {
  return (
    <div className="wf-stagger grid grid-cols-2 gap-3 xl:grid-cols-4">
      {KPIS[screen]?.map((k) => (
        <div key={k.label} className={`${BOX} min-w-0 p-3`}>
          <p className="truncate text-xs text-slate-500">{k.label}</p>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="font-heading text-2xl font-semibold tabular-nums">
              <CountUp value={k.value} />
            </span>
            <span className="truncate text-xs text-slate-400">{k.unit}</span>
          </p>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{k.delta}</span>
            <span className="hidden sm:block">
              <Spark />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, hint, extra, children, className = '' }: { title: string; hint?: string; extra?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${BOX} min-w-0 p-4 ${className}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-semibold">{title}</h2>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}

const Segment = ({ items }: { items: string[] }) => (
  <div className="flex flex-none rounded-control bg-primary/10 p-0.5 text-xs">
    {items.map((s, i) => (
      <span key={s} className={`rounded-control px-2 py-1 ${i === 0 ? 'bg-white font-medium text-primary shadow-sm' : 'text-slate-500'}`}>
        {s}
      </span>
    ))}
  </div>
);

const AreaChart = () => (
  <div className="relative">
    <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="h-40 w-full text-primary" aria-label="Khung biểu đồ đường" role="img">
      <defs>
        <linearGradient id="wf-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="wf-reveal" d="M0 115 C60 90 90 110 140 80 S230 70 280 55 320 45 350 38 V140 H0Z" fill="url(#wf-area)" />
      <path className="wf-draw" pathLength={1} d="M0 115 C60 90 90 110 140 80 S230 70 280 55 320 45 350 38" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path className="wf-reveal" d="M350 38 L400 22 M0 125 L400 45" fill="none" stroke="currentColor" strokeDasharray="4 5" opacity=".5" />
    </svg>
    <span className="wf-reveal absolute size-3 -translate-1/2 rounded-full border-2 border-primary bg-white" style={{ left: '87.5%', top: `${(38 / 140) * 100}%` }} />
  </div>
);

function Gauge({ percent, label, legend }: { percent: number; label: string; legend: [string, string][] }) {
  return (
    <>
      <svg viewBox="0 0 120 68" className="mx-auto w-40" role="img" aria-label={`${percent}% ${label}`}>
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary/10" />
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" strokeWidth="10" strokeLinecap="round" className="wf-sweep stroke-hero-accent" pathLength={100} strokeDasharray={`${percent} 100`} />
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" strokeWidth="10" strokeLinecap="round" className="wf-sweep stroke-primary" pathLength={100} strokeDasharray={`${Math.round(percent * 0.75)} 100`} />
        <text x="60" y="55" textAnchor="middle" className="fill-slate-900 text-lg font-semibold">
          <CountUp value={String(percent)} svg />%
        </text>
      </svg>
      <p className="text-center text-xs text-slate-500">{label}</p>
      <dl className="mt-3 flex flex-col gap-1.5 text-xs">
        {legend.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="truncate text-slate-600">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Overview() {
  return (
    <>
      <Kpis screen="overview" />
      <div className={`${BOX} flex flex-col gap-2 p-2 md:flex-row md:items-stretch md:overflow-x-auto`}>
        <span className="flex flex-none items-center px-2 font-heading text-xs font-semibold">Cần chú ý</span>
        {ALERTS.map((a) => (
          <div key={a.text} className="wf-btn flex flex-none flex-col justify-between md:w-52 gap-1 rounded-control border border-primary/10 bg-white p-2 text-xs xl:w-auto xl:flex-1">
            <p>{a.text}</p>
            <span className="font-medium text-primary">{a.link} →</span>
          </div>
        ))}
      </div>
      <div className="wf-stagger grid gap-3 lg:grid-cols-3">
        <Panel title="Doanh nghiệp mới theo tháng" hint="Đường đứt: mục tiêu" extra={<Segment items={['Doanh nghiệp', 'Người dùng']} />} className="lg:col-span-2">
          <AreaChart />
        </Panel>
        <Panel title="Chuyển đổi trả phí" hint="Trên tổng doanh nghiệp">
          <Gauge percent={65} label="đang trả phí" legend={LEGENDS.conversion} />
        </Panel>
      </div>
    </>
  );
}

const Row = ({ title, sub, tag }: { title: string; sub: string; tag: string }) => (
  <li className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-primary/5">
    <span className="size-9 flex-none rounded-full bg-primary/15" aria-hidden="true" />
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium">{title}</p>
      <p className="truncate text-xs text-slate-500">{sub}</p>
    </div>
    <span className="max-w-32 flex-none truncate rounded-full border border-primary/25 px-2 py-0.5 text-primary text-xs">{tag}</span>
  </li>
);

function ListScreen({ screen }: { screen: ScreenId }) {
  const list = LISTS[screen];
  if (!list) return null;
  const { rail } = list;
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex h-10 items-center rounded-control border border-slate-200 px-3 text-sm text-slate-400">{list.search}</div>
        <div className="flex gap-4 overflow-x-auto border-b border-primary/10 text-sm">
          {list.tabs.map((t, i) => (
            <span key={t} className={`flex-none pb-2 ${i === 0 ? 'border-b-2 border-primary font-medium text-primary' : 'text-slate-500'}`}>
              {t}
            </span>
          ))}
        </div>
        <ul className="wf-stagger divide-y divide-primary/10 overflow-hidden rounded-block border border-primary/10">
          {list.rows.map((r) => (
            <Row key={r.title} {...r} />
          ))}
        </ul>
      </div>
      {rail && (
        <aside className="flex flex-none flex-col gap-3 lg:w-60">
          <Panel title="Cơ cấu gói">
            <Gauge percent={rail.percent} label={rail.label} legend={rail.groups} />
          </Panel>
          <div className="rounded-block bg-linear-to-br from-primary to-hero-bg-from p-3 text-white">
            <p className="text-xs text-white/70">Việc gần nhất</p>
            <p className="mt-1 text-sm font-medium">{rail.next}</p>
            <span className="wf-btn mt-3 block rounded-control bg-white py-2 text-center text-sm font-medium text-primary">{rail.cta}</span>
          </div>
        </aside>
      )}
    </div>
  );
}

function OrgDetail() {
  return (
    <>
      <div className="flex gap-4 overflow-x-auto border-b border-primary/10 text-sm">
        {['Tổng quan', 'Người dùng', 'Vai trò', 'Nhật ký'].map((t, i) => (
          <span key={t} className={`flex-none pb-2 ${i === 0 ? 'border-b-2 border-primary font-medium text-primary' : 'text-slate-500'}`}>
            {t}
          </span>
        ))}
      </div>
      <div className="wf-stagger grid gap-3 lg:grid-cols-3">
        <Panel title="Gói dịch vụ" hint="Chuyên nghiệp · hết hạn 12/03/2027" className="lg:col-span-2">
          {ORG_USAGE.map(({ label, width }) => (
            <div key={label} className="mb-3 last:mb-0">
              <p className="mb-1 text-xs">{label}</p>
              <div className="h-2 rounded-full bg-primary/10">
                <div className="wf-grow-x h-full rounded-full bg-primary" style={{ width }} />
              </div>
            </div>
          ))}
        </Panel>
        <Panel title="Trợ lý AI" extra={<span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">Đang bật</span>}>
          <Gauge percent={38} label="hạn mức tháng này" legend={LEGENDS.assistant} />
        </Panel>
      </div>
    </>
  );
}

function Plans() {
  return (
    <>
      <Kpis screen="plans" />
      <div className="wf-stagger grid gap-3 lg:grid-cols-3">
        <Panel title="Đăng ký mới theo tháng" extra={<Segment items={['6 tháng', '12 tháng']} />} className="lg:col-span-2">
          <div className="flex h-40 items-end justify-around" role="img" aria-label="Khung biểu đồ cột">
            {PLAN_BARS.map((h) => (
              <span key={h} className="flex h-full items-end gap-1">
                <span className="wf-grow-y w-3 rounded-t bg-hero-accent/40" style={{ height: `${h}%` }} />
                <span className="wf-grow-y w-3 rounded-t bg-primary" style={{ height: `${h / 2.5}%` }} />
              </span>
            ))}
          </div>
        </Panel>
        <Panel title="Theo gói">
          <Gauge percent={39} label="chọn Chuyên nghiệp" legend={LEGENDS.plans} />
        </Panel>
      </div>
      <Panel title="Bảng giá" extra={<Segment items={['Gói combo', 'Gói lẻ', 'Đang dùng']} />}>
        <ul className="divide-y divide-primary/10 rounded-block border border-primary/10 bg-white">
          {PLAN_ROWS.map((r) => (
            <Row key={r.title} {...r} />
          ))}
        </ul>
      </Panel>
    </>
  );
}

export function Screen({ screen }: { screen: ScreenId }) {
  if (screen === 'overview') return <Overview />;
  if (screen === 'org') return <OrgDetail />;
  if (screen === 'plans') return <Plans />;
  return <ListScreen screen={screen} />;
}
