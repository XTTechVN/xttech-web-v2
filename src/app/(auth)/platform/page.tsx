'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PageHeading } from '@/components-remake';
import { getPlatformOrganizations, getPlatformStats } from '@/actions';
import { Gauge } from './_components/charts/gauge';
import { Panel } from './_components/charts/panel';
import { StatCards } from './_components/charts/stat-cards';
import { TrendChart } from './_components/charts/trend-chart';
import { ListState } from './_components/states';
import { orgStats } from './_utils/org-stats';

// Tổng quan nền tảng: mọi số liệu tính từ danh sách doanh nghiệp
export default function PlatformOverviewPage() {
  const [now] = useState(() => Date.now());
  const q = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const s = q.data ? orgStats(q.data, now) : null;
  const history = useQuery({ queryKey: ['platform-stats'], queryFn: getPlatformStats }).data;
  // Đường 6 tháng và mức thay đổi so với cuối tháng trước
  const trendOf = (key: 'organizations' | 'users' | 'paid' | 'trial') => {
    if (!history || history.length < 2) return {};
    const trend = history.map((m) => m[key]);
    const diff = trend[trend.length - 1] - trend[trend.length - 2];
    return { trend, delta: diff ? `${diff > 0 ? '+' : '−'}${Math.abs(diff)} tháng này` : 'Không đổi' };
  };
  const alerts = s
    ? [
        { count: s.trialEnding.length, text: 'doanh nghiệp hết hạn dùng thử trong 7 ngày', link: 'Xem', href: '/platform/organizations?tab=trial' },
        { count: s.expired.length, text: 'doanh nghiệp có gói đã quá hạn', link: 'Xem doanh nghiệp', href: '/platform/organizations' },
        { count: s.suspended.length, text: 'doanh nghiệp đang ngưng hoạt động', link: 'Mở', href: '/platform/organizations?tab=suspended' },
      ].filter((a) => a.count > 0)
    : [];

  return (
    <div className="flex flex-col gap-3 p-4 md:p-6">
      <PageHeading className="mb-0" eyebrow="Tổng quan" title="Quản trị nền tảng" description="Tình hình doanh nghiệp, người dùng và gói dịch vụ." />
      {q.isLoading && <ListState kind="loading" />}
      {q.isError && <ListState kind="error" onRetry={() => q.refetch()} />}
      {s && (
        <>
          <StatCards
            items={[
              { label: 'Doanh nghiệp', value: s.total, unit: 'đang quản lý', ...trendOf('organizations') },
              { label: 'Người dùng', value: s.users, unit: 'tài khoản', ...trendOf('users') },
              { label: 'Đang trả phí', value: s.paid, unit: 'doanh nghiệp', ...trendOf('paid') },
              { label: 'Đang dùng thử', value: s.trial, unit: 'doanh nghiệp', ...trendOf('trial') },
            ]}
          />
          <div className="pf-card flex flex-col gap-2 rounded-block p-2 md:flex-row md:items-stretch">
            <h2 className="flex flex-none items-center px-2 text-xs font-semibold">Cần chú ý</h2>
            {alerts.length === 0 && <p className="px-2 py-3 text-xs text-slate-500">Không có việc cần xử lý.</p>}
            {alerts.map((a) => (
              <Link key={a.text} href={a.href} className="flex min-h-11 flex-1 flex-col justify-between gap-1 rounded-control border border-primary/10 bg-white p-2 text-xs hover:border-primary/40">
                <span>
                  {a.count} {a.text}
                </span>
                <span className="font-medium text-primary">{a.link} →</span>
              </Link>
            ))}
          </div>
          <div className="pf-stagger grid gap-3 lg:grid-cols-3">
            <Panel title="Doanh nghiệp mới theo tháng" hint="6 tháng gần nhất" className="lg:col-span-2">
              <TrendChart data={s.byMonth} label="Doanh nghiệp mới theo tháng" />
            </Panel>
            <Panel title="Chuyển đổi trả phí" hint="Trên tổng doanh nghiệp">
              <Gauge
                percent={s.paidPercent}
                label="đang trả phí"
                legend={[
                  ['Trả phí', s.paid],
                  ['Dùng thử', s.trial],
                  ['Miễn phí', s.free],
                  ['Chưa có gói', s.noPlan],
                ]}
              />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
