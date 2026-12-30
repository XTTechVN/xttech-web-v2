'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Tag } from '@/components-remake';
import { ChangePlanDrawer } from './change-plan-drawer';
import { PlanCompare } from './plan-compare';
import { ListState } from '../../../_components/states';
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

const day = (iso: string) => new Date(iso).toLocaleDateString('vi-VN');

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 px-4 py-2 text-sm">
      <dt className="flex-none text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right tabular-nums text-slate-900">{children}</dd>
    </div>
  );
}

// Dòng thời hạn trong thẻ Thông tin
function Term({ expiresAt, daysLeft, soon }: { expiresAt: string | null; daysLeft: number | null; soon: boolean }) {
  if (!expiresAt) return <Row label="Thời hạn">Không hết hạn</Row>;
  return (
    <Row label="Thời hạn">
      <span className={soon ? 'font-medium text-amber-700' : undefined}>
        Còn {Math.max(0, daysLeft ?? 0)} ngày · đến {day(expiresAt)}
      </span>
    </Row>
  );
}

// Phần đã qua của kỳ, tính theo số ngày còn lại
const passedPercent = (startedAt: string, expiresAt: string, daysLeft: number) => {
  const total = new Date(expiresAt).getTime() - new Date(startedAt).getTime();
  return total > 0 ? Math.min(100, Math.max(0, 100 - (daysLeft * 86_400_000 * 100) / total)) : 100;
};

// Hai dòng gói và thời hạn trong thẻ Thông tin ở trang tổng quan: chỉ xem, đổi gói ở tab Gói dịch vụ
export function PlanRows({ orgId }: { orgId: number }) {
  const sub = useQuery({ queryKey: ['pricing', 'org-subscription', orgId], queryFn: () => getOrgSubscription(orgId), retry: false });
  const s = sub.data;
  if (sub.isError)
    return (
      <Row label="Gói">
        <Button variant="outline" onClick={() => sub.refetch()}>
          Không tải được, thử lại
        </Button>
      </Row>
    );
  if (!s) return <Row label="Gói">…</Row>;

  return (
    <>
      <Row label="Gói">
        <span className="flex flex-wrap items-center justify-end gap-2 font-medium">
          {s.planName}
          {s.isTrial && <Tag tone="amber">Dùng thử</Tag>}
        </span>
      </Row>
      <Term expiresAt={s.expiresAt} daysLeft={s.daysLeft} soon={s.expiringSoon} />
    </>
  );
}

// Tab Gói dịch vụ: tóm tắt gói đang dùng, mục mua thêm, rồi các gói đặt cạnh nhau để so sánh và đổi
export function PlanBlock({ orgId, standard }: { orgId: number; standard: boolean }) {
  // null = ngăn đóng; số = gói được chọn sẵn trong ngăn
  const [changing, setChanging] = useState<number | null>(null);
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
  if (queries.some((q) => q.isError)) return <ListState kind="error" onRetry={() => queries.forEach((q) => q.refetch())} />;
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
  const status = s.isTrial ? <Tag tone="amber">Dùng thử</Tag> : s.status === 'active' ? <Tag tone="green">Đang dùng</Tag> : null;
  const priceNote = s.isTrial
    ? 'Đang dùng thử, chưa tính phí gói'
    : addonMonth > 0
      ? `Gói ${money(planPrice)} + mua thêm ${money(addonMonth)} × ${months} tháng`
      : 'Theo bảng giá, chưa gồm ưu đãi và phụ thu';

  const left = Math.max(0, s.daysLeft ?? 0);

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <section aria-labelledby="org-plan" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <h2 id="org-plan" className="text-sm font-semibold text-slate-900">
            Gói đang dùng
          </h2>
          <Button onClick={() => setChanging(s.planId)}>Đổi gói</Button>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] divide-y divide-slate-100 border-t border-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="min-w-0 p-4">
            <p className="text-xs text-slate-500">Gói</p>
            <p className="flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold text-slate-900">
              {plan.name}
              {status}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {[isRetail ? `Mua lẻ ${s.moduleKeys.length} phân hệ` : 'Gói combo', cycle?.label].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="min-w-0 p-4">
            <p className="text-xs text-slate-500">Thời hạn</p>
            <p className={`text-2xl font-semibold tabular-nums ${s.expiringSoon ? 'text-amber-700' : 'text-slate-900'}`}>
              {s.expiresAt ? `Còn ${left} ngày` : 'Không hết hạn'}
            </p>
            {s.expiresAt && (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  <div
                    className={`h-full rounded-full ${s.expiringSoon ? 'bg-amber-500' : 'bg-primary'}`}
                    style={{ width: `${passedPercent(s.startedAt, s.expiresAt, left)}%` }}
                  />
                </div>
                <p className="mt-1 flex justify-between gap-2 text-xs tabular-nums text-slate-500">
                  <span>Từ {day(s.startedAt)}</span>
                  <span>Đến {day(s.expiresAt)}</span>
                </p>
              </>
            )}
          </div>
          <div className="min-w-0 p-4">
            <p className="text-xs text-slate-500">Tạm tính{cycle && !s.isTrial ? ` cho ${cycle.label.toLowerCase()}` : ''}</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900">{s.isTrial && total === 0 ? '0 đ' : money(total)}</p>
            <p className="mt-1 text-xs text-slate-500">{priceNote}</p>
          </div>
        </div>
        {rows.length > 0 && (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {rows.map(({ a, qty }) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                <span className="min-w-0 truncate text-slate-600">
                  Mua thêm: {a.unitLabel} × {qty}
                </span>
                <span className="flex-none tabular-nums text-slate-900">{money(a.priceMonth * qty)} / tháng</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <PlanCompare sub={s} plans={plans.data ?? []} onPick={setChanging} />
      <ChangePlanDrawer
        sub={s}
        plans={plans.data ?? []}
        initialPlanId={changing ?? undefined}
        isOpen={changing !== null}
        onClose={() => setChanging(null)}
      />
    </div>
  );
}
