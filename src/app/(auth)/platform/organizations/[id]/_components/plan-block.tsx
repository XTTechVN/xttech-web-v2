'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Tag } from '@/components-remake';
import { getOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, getPricingModules, getPricingPlans, getRetailPrices } from '@/actions';
import { moduleShortName } from '@/utils';
import { LimitList, usedOf } from '@/components/subscription/limit-list';
import { CYCLES, dateText, retailTotal } from '../../../plans/_components/plan-data';
import { ListState } from '../../../_components/states';
import { ChangePlanDrawer } from './change-plan-drawer';

// Khối gói ở tab Cấu hình: gói đang dùng và mọi hạn mức ở một chỗ; chọn gói, mua lẻ, mua thêm làm trong ngăn Đổi gói
export function PlanBlock({ orgId }: { orgId: number }) {
  const [changing, setChanging] = useState(false);
  const sub = useQuery({ queryKey: ['pricing', 'org-subscription', orgId], queryFn: () => getOrgSubscription(orgId), retry: false });
  const plans = useQuery({ queryKey: ['pricing', 'plans'], queryFn: getPricingPlans });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const catalog = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });
  const bought = useQuery({ queryKey: ['pricing', 'org-addons', orgId], queryFn: () => getOrgSubscriptionAddons(orgId) });
  const retail = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices });
  const queries = [sub, plans, modules, catalog, bought, retail];
  if (queries.some((q) => q.isError)) return <ListState kind="error" onRetry={() => queries.forEach((q) => q.refetch())} />;
  const s = sub.data;
  const plan = plans.data?.find((p) => p.id === s?.planId);

  if (!s || !plan || !modules.data || !catalog.data || !bought.data || !retail.data) {
    return <div className="h-56 animate-pulse rounded-block bg-slate-50" aria-busy="true" />;
  }

  // Mục mua thêm tính theo tháng; gói combo tính theo cả chu kỳ. Chưa có chu kỳ (gói miễn phí, dùng thử) thì chỉ tính theo tháng
  const cycle = CYCLES.find((c) => c.value === s.cycle);
  const isRetail = s.moduleKeys.length > 0;
  const planPrice =
    cycle && !s.isTrial
      ? isRetail
        ? retailTotal(retail.data, s.moduleKeys, plan.code, cycle.value)
        : (plan.prices.find((x) => x.cycle === cycle.value)?.price ?? 0)
      : 0;
  const rows = bought.data.flatMap((b) => {
    const a = catalog.data.find((x) => x.id === b.addonId);
    return a ? [{ a, qty: b.quantity }] : [];
  });
  const addonMonth = rows.reduce((sum, r) => sum + r.a.priceMonth * r.qty, 0);
  const total = planPrice + addonMonth * (cycle?.months ?? 1);
  const note = [
    s.expiresAt ? `còn ${Math.max(0, s.daysLeft ?? 0)} ngày, đến ${dateText(s.expiresAt)}` : 'Không hết hạn',
    total > 0 ? `${total.toLocaleString('vi-VN')} đ${cycle && !s.isTrial ? ` / ${cycle.label.toLowerCase()}` : ''}` : null,
    isRetail ? `Mua lẻ ${s.moduleKeys.length} phân hệ` : null,
    ...rows.map(({ a, qty }) => `thêm ${a.unitLabel} × ${qty}`),
  ]
    .filter(Boolean)
    .join(' · ');

  const ratio = (key: string) => {
    const cap = s.limits?.find((l) => l.limitKey === key)?.limitValue;
    const used = s.usage ? usedOf(key, s.usage) : null;
    if (cap == null || used === null) return -1;
    return cap === 0 ? Number(used > 0) : used / cap;
  };
  // Chỉ hiện phân hệ có trần số, chỗ căng nhất đứng đầu
  const capped = modules.data
    .filter((m) => s.limits?.some((l) => l.limitKey === m.key && l.limitValue !== null))
    .sort((a, b) => ratio(b.key) - ratio(a.key));

  return (
    <section aria-labelledby="org-plan" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <h2 id="org-plan" className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold text-slate-900">
            {plan.name}
            {s.isTrial && <Tag tone="amber">Dùng thử</Tag>}
          </h2>
          <p className={`text-sm tabular-nums ${s.expiringSoon ? 'font-medium text-amber-700' : 'text-slate-500'}`}>{note}</p>
        </div>
        <Button className="flex-none" onClick={() => setChanging(true)}>
          Đổi gói
        </Button>
      </div>
      {capped.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-6 text-center text-sm text-slate-500">Gói này không giới hạn mức dùng.</p>
      ) : (
        <LimitList grid items={capped.map((m) => ({ key: m.key, name: moduleShortName(m.key, m.name) }))} limits={s.limits} usage={s.usage} />
      )}
      <ChangePlanDrawer sub={s} plans={plans.data ?? []} initialPlanId={s.planId} isOpen={changing} onClose={() => setChanging(false)} />
    </section>
  );
}
