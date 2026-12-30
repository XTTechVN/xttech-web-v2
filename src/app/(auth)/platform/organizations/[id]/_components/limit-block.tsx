'use client';

import { useQuery } from '@tanstack/react-query';
import { getOrgSubscription, getPricingModules } from '@/actions';
import { moduleShortName } from '@/utils';
import { LimitList } from '@/components/subscription/limit-list';
import { ListState } from '../../../_components/states';

// Khối Mức sử dụng ở trang tổng quan: hạn mức thực dùng (gói + mua thêm) so với mức đang dùng
export function LimitBlock({ orgId, standard }: { orgId: number; standard: boolean }) {
  const sub = useQuery({
    queryKey: ['pricing', 'org-subscription', orgId],
    queryFn: () => getOrgSubscription(orgId),
    retry: false,
    enabled: standard,
  });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules, enabled: standard });
  if (!standard) return null;
  if (sub.isError || modules.isError) return <ListState kind="error" onRetry={() => [sub.refetch(), modules.refetch()]} />;
  const s = sub.data;
  // Chỉ hiện phân hệ có trần số (vẽ được thanh tiến độ)
  const capped = (modules.data ?? []).filter((m) => s?.limits?.some((l) => l.limitKey === m.key && l.limitValue !== null));

  return (
    <section aria-labelledby="org-limits" className="flex min-w-0 flex-col overflow-hidden rounded-block border border-slate-200/80 bg-white [&>ul]:flex [&>ul]:flex-1 [&>ul]:flex-col [&>ul>li]:flex [&>ul>li]:flex-1 [&>ul>li]:flex-col [&>ul>li]:justify-center">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
        <h2 id="org-limits" className="text-sm font-semibold text-slate-900">
          Mức sử dụng
        </h2>
      </div>
      {!s || !modules.data ? (
        <div className="h-32 animate-pulse border-t border-slate-100 bg-slate-50" aria-busy="true" />
      ) : capped.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-6 text-center text-sm text-slate-500">Gói này không giới hạn mức dùng.</p>
      ) : (
        <LimitList items={capped.map((m) => ({ key: m.key, name: moduleShortName(m.key, m.name) }))} limits={s.limits} usage={s.usage} />
      )}
    </section>
  );
}
