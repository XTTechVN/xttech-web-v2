'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Tag } from '@/components-remake';
import { ChangePlanDrawer } from './change-plan-drawer';
import { getOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, getPricingPlans, getRetailPrices } from '@/actions';
import { retailTotal } from '../../../plans/_components/plan-data';
import type { PricingCycle } from '@/types';

const CYCLE: Record<PricingCycle, { label: string; months: number }> = {
  m: { label: 'Theo tháng', months: 1 },
  y1: { label: '1 năm', months: 12 },
  y2: { label: '2 năm', months: 24 },
  y3: { label: '3 năm', months: 36 },
};
const money = (n: number) => (n === 0 ? 'Miễn phí' : `${n.toLocaleString('vi-VN')} đ`);

function Line({ title, note, value, expiry }: { title: React.ReactNode; note?: string; value: string; expiry: string }) {
  return (
    <li className="flex items-start justify-between gap-3 px-4 py-2 text-sm">
      <div className="min-w-0">
        <p className="truncate text-slate-900">{title}</p>
        <p className="truncate text-xs text-slate-500">{[note, expiry].filter(Boolean).join(' · ')}</p>
      </div>
      <span className="flex-none text-right tabular-nums text-slate-900">{value}</span>
    </li>
  );
}

// Khối Gói đang dùng ở trang tổng quan: gói combo, từng mục mua thêm, ngày hết hạn và tổng tạm tính theo bảng giá
export function PlanBlock({ orgId, standard }: { orgId: number; standard: boolean }) {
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
  if (!standard || sub.isError || plans.isError || catalog.isError || bought.isError || retail.isError) return null;
  const s = sub.data;
  const plan = plans.data?.find((p) => p.id === s?.planId);

  if (!s || !plan || !catalog.data || !bought.data || !retail.data) {
    return <div className="h-32 animate-pulse rounded-block bg-slate-50" aria-busy="true" />;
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
  // Mục mua thêm đi theo đăng ký nên cùng ngày hết hạn với gói
  const expiry = s.expiresAt ? `Hết hạn ${new Date(s.expiresAt).toLocaleDateString('vi-VN')}` : 'Không hết hạn';

  return (
    <section aria-labelledby="org-plan" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 id="org-plan" className="text-sm font-semibold text-slate-900">
          Gói đang dùng
        </h2>
        <div className="flex items-center gap-2">
          {s.status === 'trial' && <Tag tone="amber">Dùng thử</Tag>}
          <Button variant="outline" onClick={() => setChanging(true)}>
            Đổi gói
          </Button>
        </div>
      </div>
      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        <Line title={<Tag tone="blue">{plan.name}</Tag>} note={isRetail ? `Mua lẻ ${s.moduleKeys.length} phân hệ · ${cycle?.label}` : cycle?.label} value={s.isTrial ? 'Dùng thử' : money(planPrice)} expiry={expiry} />
        {rows.map(({ a, qty }) => (
          <Line key={a.id} title={`${a.unitLabel} × ${qty}`} note="Mua thêm" value={`${money(a.priceMonth * qty)} / tháng`} expiry={expiry} />
        ))}
      </ul>
      <div className="border-t border-slate-100 px-4 py-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium text-slate-900">Tổng thanh toán</span>
          <span className="font-semibold tabular-nums text-slate-900">{money(total)}</span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Tạm tính theo bảng giá{cycle ? ` cho ${cycle.label.toLowerCase()}` : ''}
          {addonMonth > 0 ? `: gói ${money(planPrice)} + mua thêm ${money(addonMonth)} × ${months} tháng` : ''}. Chưa gồm ưu đãi và phụ thu.
        </p>
      </div>
      <ChangePlanDrawer sub={s} plans={plans.data ?? []} isOpen={changing} onClose={() => setChanging(false)} />
    </section>
  );
}
