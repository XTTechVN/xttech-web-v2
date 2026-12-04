'use client';

import { useQuery } from '@tanstack/react-query';
import { getOrgSubscription, getPricingModules } from '@/actions';
import { moduleShortName } from '@/utils';
import { LimitList } from '@/components/subscription/limit-list';

// Khối Hạn mức ở trang tổng quan: hạn mức thực dùng (gói + mua thêm) so với mức đang dùng
export function LimitBlock({ orgId, standard }: { orgId: number; standard: boolean }) {
  const sub = useQuery({
    queryKey: ['pricing', 'org-subscription', orgId],
    queryFn: () => getOrgSubscription(orgId),
    retry: false,
    enabled: standard,
  });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules, enabled: standard });
  if (!standard || sub.isError || modules.isError) return null;
  const s = sub.data;

  return (
    <section aria-labelledby="org-limits" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
        <h2 id="org-limits" className="text-sm font-semibold text-slate-900">
          Hạn mức
        </h2>
      </div>
      {!s || !modules.data ? (
        <div className="h-32 animate-pulse border-t border-slate-100 bg-slate-50" aria-busy="true" />
      ) : (
        <LimitList items={modules.data.map((m) => ({ key: m.key, name: moduleShortName(m.key, m.name) }))} limits={s.limits} usage={s.usage} />
      )}
    </section>
  );
}
