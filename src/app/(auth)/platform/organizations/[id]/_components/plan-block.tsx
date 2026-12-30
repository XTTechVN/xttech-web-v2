'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChangePlanDrawer } from './change-plan-drawer';
import { StatTile, TileAction } from './stat-tile';
import { ListState } from '../../../_components/states';
import { getOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, getPricingPlans, getRetailPrices } from '@/actions';
import { usedOf } from '@/components/subscription/limit-list';
import { retailTotal } from '../../../plans/_components/plan-data';
import type { PricingCycle } from '@/types';

const CYCLE: Record<PricingCycle, { label: string; months: number }> = {
  m: { label: 'Theo tháng', months: 1 },
  y1: { label: '1 năm', months: 12 },
  y2: { label: '2 năm', months: 24 },
  y3: { label: '3 năm', months: 36 },
};

const money = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
const num = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const day = (iso: string) => new Date(iso).toLocaleDateString('vi-VN');

// Ba ô số liệu ở tab Cấu hình: nhân sự, lưu trữ so với hạn mức, và gói đang dùng; chọn gói, mua lẻ, mua thêm làm trong ngăn Đổi gói
export function PlanTiles({ orgId, standard }: { orgId: number; standard: boolean }) {
  const [changing, setChanging] = useState(false);
  const sub = useQuery({
    queryKey: ['pricing', 'org-subscription', orgId],
    queryFn: () => getOrgSubscription(orgId),
    retry: false,
    enabled: standard,
  });
  const plans = useQuery({ queryKey: ['pricing', 'plans'], queryFn: getPricingPlans, enabled: standard });
  const catalog = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons, enabled: standard });
  const bought = useQuery({ queryKey: ['pricing', 'org-addons', orgId], queryFn: () => getOrgSubscriptionAddons(orgId), enabled: standard });
  const retail = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices, enabled: standard });
  if (!standard) return null;
  const queries = [sub, plans, catalog, bought, retail];
  if (queries.some((q) => q.isError)) return <div className="col-span-2"><ListState kind="error" onRetry={() => queries.forEach((q) => q.refetch())} /></div>;
  const s = sub.data;
  const plan = plans.data?.find((p) => p.id === s?.planId);

  if (!s || !plan || !catalog.data || !bought.data || !retail.data) {
    return <div className="col-span-2 h-36 animate-pulse rounded-block bg-slate-50 xl:col-span-3" aria-busy="true" />;
  }

  // Mục mua thêm tính theo tháng; gói combo tính theo cả chu kỳ. Chưa có chu kỳ (gói miễn phí, dùng thử) thì chỉ tính theo tháng
  const cycle = s.cycle ? CYCLE[s.cycle] : null;
  const months = cycle?.months ?? 1;
  const isRetail = s.moduleKeys.length > 0;
  const planPrice =
    s.cycle && !s.isTrial
      ? isRetail
        ? retailTotal(retail.data, s.moduleKeys, plan.code, s.cycle)
        : (plan.prices.find((x) => x.cycle === s.cycle)?.price ?? 0)
      : 0;
  const rows = bought.data.flatMap((b) => {
    const a = catalog.data.find((x) => x.id === b.addonId);
    return a ? [{ a, qty: b.quantity }] : [];
  });
  const addonMonth = rows.reduce((sum, r) => sum + r.a.priceMonth * r.qty, 0);
  const total = planPrice + addonMonth * months;
  const left = Math.max(0, s.daysLeft ?? 0);
  const length = s.expiresAt ? new Date(s.expiresAt).getTime() - new Date(s.startedAt).getTime() : 0;
  // Phần đã qua của kỳ; gói không hết hạn thì không vẽ
  const passed = length > 0 ? 1 - (left * 86_400_000) / length : undefined;

  // Ô hạn mức: đang dùng so với trần (gói + mua thêm)
  const quota = (key: string, label: string, suffix: string) => {
    const cap = s.limits?.find((l) => l.limitKey === key)?.limitValue ?? null;
    const used = s.usage ? usedOf(key, s.usage) : null;
    const ratio = cap === null || used === null ? undefined : cap === 0 ? Number(used > 0) : used / cap;
    const over = cap !== null && used !== null && used > cap;
    return (
      <StatTile
        label={label}
        value={used === null ? '—' : num(used)}
        suffix={cap === null ? suffix : `/ ${num(cap)} ${suffix}`}
        ratio={ratio}
        tone={over ? 'danger' : (ratio ?? 0) >= 0.8 ? 'warn' : 'primary'}
        note={cap === null ? 'Không giới hạn' : used === null ? '' : over ? `Vượt ${num(used - cap)} ${suffix}` : `Còn ${num(cap - used)} ${suffix}`}
      />
    );
  };
  const buying = [isRetail ? `Mua lẻ ${s.moduleKeys.length} phân hệ` : null, ...rows.map(({ a, qty }) => `thêm ${a.unitLabel} × ${qty}`)].filter(Boolean);

  return (
    <>
      {quota('hr', 'Nhân sự', 'người')}
      {quota('doc', 'Lưu trữ', 'GB')}
      <StatTile
        label="Gói dịch vụ"
        value={plan.name}
        ratio={passed}
        tone={s.expiringSoon ? 'warn' : 'primary'}
        note={[
          s.isTrial ? 'Dùng thử' : null,
          s.expiresAt ? `còn ${left} ngày, đến ${day(s.expiresAt)}` : 'Không hết hạn',
          total > 0 ? `${money(total)}${cycle && !s.isTrial ? ` / ${cycle.label.toLowerCase()}` : ''}` : null,
          ...buying,
        ]
          .filter(Boolean)
          .join(' · ')}
        action={<TileAction onClick={() => setChanging(true)}>Đổi gói</TileAction>}
      />
      <ChangePlanDrawer sub={s} plans={plans.data ?? []} initialPlanId={s.planId} isOpen={changing} onClose={() => setChanging(false)} />
    </>
  );
}
