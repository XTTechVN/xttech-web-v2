'use client';

import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Button, Tag } from '@/components-remake';
import { getOrgSubscription } from '@/actions';
import { ListState } from '../../../_components/states';

// Dải gói đang dùng ở trang Tổng quan: chỉ xem; đổi gói, gia hạn làm ở tab Cấu hình
export function PlanSummary({ orgId }: { orgId: number }) {
  const router = useRouter();
  const sub = useQuery({ queryKey: ['pricing', 'org-subscription', orgId], queryFn: () => getOrgSubscription(orgId), retry: false });
  if (sub.isError) return <ListState kind="error" onRetry={() => sub.refetch()} />;
  const s = sub.data;
  if (!s) return <div className="h-[4.5rem] animate-pulse rounded-block bg-slate-50" aria-busy="true" />;

  const term = s.expiresAt
    ? `Còn ${Math.max(0, s.daysLeft ?? 0)} ngày · đến ${new Date(s.expiresAt).toLocaleDateString('vi-VN')}`
    : 'Không hết hạn';

  return (
    <section aria-label="Gói đang dùng" className="flex items-center justify-between gap-3 rounded-block border border-slate-200/80 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold text-slate-900">
          {s.planName}
          {s.isTrial && <Tag tone="amber">Dùng thử</Tag>}
        </p>
        <p className={`text-sm tabular-nums ${s.expiringSoon ? 'font-medium text-amber-700' : 'text-slate-500'}`}>{term}</p>
      </div>
      <Button variant="outline" onClick={() => router.push(`/platform/organizations/${orgId}/config`)}>
        Đổi gói
      </Button>
    </section>
  );
}
