import Link from 'next/link';
import { Gauge } from '../../_components/charts/gauge';
import { Panel } from '../../_components/charts/panel';
import type { orgStats } from '../../_utils/org-stats';

// Cột tóm tắt cạnh danh sách: cơ cấu gói và doanh nghiệp sắp hết dùng thử gần nhất
export function OrgRail({ stats, now }: { stats: ReturnType<typeof orgStats>; now: number }) {
  const next = [...stats.trialEnding].sort((a, b) => String(a.planExpiresAt).localeCompare(String(b.planExpiresAt)))[0];
  const days = next?.planExpiresAt ? Math.ceil((new Date(next.planExpiresAt).getTime() - now) / 86_400_000) : 0;

  return (
    <aside className="pf-stagger flex flex-none flex-col gap-3 md:flex-row md:items-start md:[&>*]:flex-1 2xl:w-60 2xl:flex-col">
      <Panel title="Cơ cấu gói">
        <Gauge percent={stats.paidPercent} label="đang trả phí" legend={[...stats.plans, ['Chưa có gói', stats.noPlan]]} />
      </Panel>
      {next && (
        <div className="rounded-block bg-linear-to-br from-primary to-hero-bg-from p-3 text-white">
          <p className="text-xs text-white/70">Việc gần nhất</p>
          <p className="mt-1 text-sm font-medium">
            {next.name} hết dùng thử sau {days} ngày
          </p>
          <Link href={`/platform/organizations/${next.id}`} className="mt-3 flex min-h-11 items-center justify-center rounded-control bg-white text-sm font-medium text-primary">
            Mở doanh nghiệp
          </Link>
        </div>
      )}
    </aside>
  );
}
