'use client';

// Tổng quan trả lời một câu: doanh nghiệp này có gì cần xử lý? Gói và hạn → mức sử dụng (chỗ vượt đứng đầu) → hoạt động.
// Người dùng, vai trò, nhật ký đã có tab riêng nên không lặp lại ở đây. Màu, chữ, bo góc theo dự án.
import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { getPlatformOrganizations, getPlatformOrgAuditLogs } from '@/actions';
import { AuditRow } from '../../_components/audit-row';
import { LimitBlock } from './_components/limit-block';
import { PlanSummary } from './_components/plan-summary';
import { ListState } from '../../_components/states';

export default function PlatformOrganizationOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = use(params).id;
  const orgId = Number(id);
  const base = `/platform/organizations/${id}`;
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const recent = useQuery({ queryKey: ['platform-org-audit-recent', orgId], queryFn: () => getPlatformOrgAuditLogs(orgId, 0, 5) });
  const org = orgs.data?.find((o) => o.id === orgId);
  if (!org) return null;

  const standard = org.kind === 'standard';

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      {standard && <PlanSummary orgId={orgId} />}
      <div className={`grid grid-cols-[minmax(0,1fr)] items-start gap-3 md:gap-4 ${standard ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}`}>
        {standard && <LimitBlock orgId={orgId} />}
        <section aria-labelledby="org-recent" className="min-w-0 overflow-hidden rounded-block border border-slate-200/80 bg-white">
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
                  <AuditRow log={l} compact />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
