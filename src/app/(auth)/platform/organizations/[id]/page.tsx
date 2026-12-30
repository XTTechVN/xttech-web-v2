'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { getPlatformOrganizations, getPlatformOrgAuditLogs, getPlatformOrgRoles } from '@/actions';
import { AuditRow } from '../../_components/audit-row';
import { LimitBlock } from './_components/limit-block';
import { PlanRows } from './_components/plan-block';
import { ListState } from '../../_components/states';

export default function PlatformOrganizationOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = use(params).id;
  const orgId = Number(id);
  const base = `/platform/organizations/${id}`;
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const roles = useQuery({ queryKey: ['platform-org-roles', orgId], queryFn: () => getPlatformOrgRoles(orgId) });
  const recent = useQuery({ queryKey: ['platform-org-audit-recent', orgId], queryFn: () => getPlatformOrgAuditLogs(orgId, 0, 5) });
  const org = orgs.data?.find((o) => o.id === orgId);
  if (!org) return null;

  const standard = org.kind === 'standard';
  const info: [string, string][] = [
    ['Mã', org.code],
    ['Loại', standard ? 'Doanh nghiệp' : 'Quản trị nền tảng'],
    ['Ngày tạo', new Date(org.createdAt).toLocaleDateString('vi-VN')],
  ];
  // Số đang tải thì hiện …, không hiện 0 giả
  const links: [string, string, number | string][] = [
    ['Người dùng', `${base}/users`, org.userCount],
    ['Vai trò', `${base}/roles`, roles.data?.length ?? '…'],
    ['Nhật ký', `${base}/audit`, recent.data?.meta.total ?? '…'],
  ];

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-3 md:gap-4 ${standard ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}`}>
        <section aria-labelledby="org-info" className="flex min-w-0 flex-col overflow-hidden rounded-block border border-slate-200/80 bg-white">
          <h2 id="org-info" className="px-4 py-3 text-sm font-semibold text-slate-900">
            Thông tin
          </h2>
          <dl className={`flex flex-col divide-y divide-slate-100 border-t border-slate-100 *:flex-1 ${standard ? 'flex-[5]' : 'flex-[3]'}`}>
            {standard && <PlanRows orgId={orgId} />}
            {info.map(([k, v]) => (
              <div key={k} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2 text-sm">
                <dt className="flex-none text-slate-500">{k}</dt>
                <dd className="min-w-0 truncate text-right text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="flex flex-[3] flex-col divide-y divide-slate-100 border-t border-slate-100 *:flex-1">
            {links.map(([label, href, count]) => (
              <li key={label}>
                <Link
                  href={href}
                  className="flex h-full min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm text-slate-500 hover:bg-slate-50"
                >
                  {label}
                  <span className="flex items-center gap-1 font-medium tabular-nums text-slate-900">
                    {count}
                    <ChevronRight size={16} aria-hidden="true" className="text-slate-400" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {standard && <LimitBlock orgId={orgId} standard={standard} />}
      </div>
      <section aria-labelledby="org-recent" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
        <div className="flex items-center justify-between px-4">
          <h2 id="org-recent" className="py-3 text-sm font-semibold text-slate-900">
            Hoạt động gần đây
          </h2>
          <Link href={`${base}/audit`} className="inline-flex min-h-11 items-center gap-0.5 text-sm font-medium text-primary active:opacity-70">
            Xem tất cả
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="border-t border-slate-100">
          {recent.isLoading && <div className="h-16 animate-pulse bg-slate-50" aria-busy="true" />}
          {recent.isError && <ListState kind="error" onRetry={() => recent.refetch()} />}
          {recent.data?.items.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-500">Chưa có hoạt động.</p>}
          <ul className="divide-y divide-slate-100">
            {recent.data?.items.map((l) => (
              <li key={l.id}>
                <AuditRow log={l} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
