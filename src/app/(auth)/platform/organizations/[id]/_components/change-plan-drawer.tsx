'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Input } from '@/components';
import { Button, Chip, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Tag } from '@/components-remake';
import { changeOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, getRetailPrices, setOrgSubscriptionAddons } from '@/actions';
import type { OrgSubscription, PricingCycle, PricingPlan } from '@/types';
import { OrgAddons, orgAddonsKey } from '../../../plans/_components/org-addons';
import { RetailModules } from '../../../plans/_components/retail-modules';
import { CYCLES, dateInput, priceOf, priceText, retailTotal, subCapOf } from '../../../plans/_components/plan-data';
import { FREE_PLAN_CODE } from '../../../_constants/platform.constants';

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

// Một hạn mức trên dòng gói; null = không giới hạn
const capText = (cap: number | null, unit: string) => (cap === null ? `không giới hạn ${unit}` : `${cap.toLocaleString('vi-VN')} ${unit}`);

// Ít lựa chọn cố định nên dùng chip thay ô chọn
function Choice({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex gap-2">
        {options.map((o) => (
          <Chip key={o.value} selected={o.value === value} className="flex-1 px-2" onClick={() => onChange(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

// Gói dùng thử không có chu kỳ nên form điền sẵn giá trị này
const DEFAULT_CYCLE: PricingCycle = 'y1';

// Người dùng có đổi gói, chu kỳ, ngày hết hạn hay phân hệ so với lúc mở form không. Đổi là mở đăng ký mới (dùng thử thành trả phí)
const changesPlan = (sub: OrgSubscription, planId: number, cycle: PricingCycle | null, expiresAt: string | null, moduleKeys: string[]) =>
  planId !== sub.planId ||
  cycle !== (sub.isTrial ? DEFAULT_CYCLE : sub.cycle) ||
  (expiresAt?.slice(0, 10) ?? null) !== (sub.expiresAt?.slice(0, 10) ?? null) ||
  [...moduleKeys].sort().join() !== [...sub.moduleKeys].sort().join();

function ChangeForm({
  sub,
  plans,
  initialPlanId,
  saving,
  onClose,
  onSave,
}: {
  sub: OrgSubscription;
  plans: PricingPlan[];
  initialPlanId?: number;
  saving: boolean;
  onClose: () => void;
  onSave: (planId: number, cycle: PricingCycle | null, expiresAt: string | null, addonEdits: Record<number, number>, moduleKeys: string[]) => void;
}) {
  const [planId, setPlanId] = useState(String(initialPlanId ?? sub.planId));
  const [cycle, setCycle] = useState<string>(sub.cycle ?? DEFAULT_CYCLE);
  const [expiresAt, setExpiresAt] = useState(dateInput(sub.expiresAt));
  const [error, setError] = useState('');
  const [retail, setRetail] = useState(sub.moduleKeys.length > 0);
  const [picked, setPicked] = useState(sub.moduleKeys);
  const [moduleError, setModuleError] = useState('');
  const plan = plans.find((p) => String(p.id) === planId);
  // mua thêm đi theo doanh nghiệp: hạn mức = hạn mức gói chọn + phần mua thêm (đã lưu, cộng phần đang sửa)
  const free = plan?.code === FREE_PLAN_CODE;
  const keys = retail && !free ? picked : [];
  const [addonEdits, setAddonEdits] = useState<Record<number, number>>({});
  const addons = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });
  const savedAddons = useQuery({ queryKey: orgAddonsKey(sub.orgId), queryFn: () => getOrgSubscriptionAddons(sub.orgId) });
  const capFor = (p: PricingPlan, key: string) => {
    const base = subCapOf(plans, p.id, keys, key);
    if (base === null) return null;
    const extra = (addons.data ?? [])
      .filter((a) => a.limitKey === key)
      .reduce((s, a) => s + a.quantity * (addonEdits[a.id] ?? savedAddons.data?.find((c) => c.addonId === a.id)?.quantity ?? 0), 0);
    return base + extra;
  };
  const prices = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices });
  const used = { users: sub.usage?.users ?? 0, projects: sub.usage?.projects ?? 0 };
  const months = CYCLES.find((c) => c.value === cycle)?.months ?? 1;
  const addonMonth = (addons.data ?? []).reduce(
    (s, a) => s + a.priceMonth * (addonEdits[a.id] ?? savedAddons.data?.find((c) => c.addonId === a.id)?.quantity ?? 0),
    0,
  );
  // Tổng tiền ở đáy ngăn: gói trả phí tính cả chu kỳ, gói miễn phí chỉ còn tiền mua thêm mỗi tháng
  const planPrice = !plan || free ? 0 : retail ? retailTotal(prices.data ?? [], keys, plan.code, cycle as PricingCycle) : priceOf(plan, cycle as PricingCycle);
  const total = free ? addonMonth : planPrice + addonMonth * months;
  const term = free ? (addonMonth > 0 ? 'mỗi tháng' : 'không hết hạn') : `cho ${cycle === 'm' ? '1 tháng' : CYCLES.find((c) => c.value === cycle)?.label}`;
  const endsTrial = sub.isTrial && changesPlan(sub, Number(planId), free ? null : (cycle as PricingCycle), free ? null : expiresAt, keys);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!free && (!expiresAt || new Date(`${expiresAt}T23:59:59`) <= new Date())) return setError('Chọn ngày hết hạn ở tương lai.');
    if (!free && retail && picked.length === 0) return setModuleError('Chọn ít nhất một phân hệ.');
    onSave(Number(planId), free ? null : (cycle as PricingCycle), free ? null : `${expiresAt}T23:59:59+07:00`, addonEdits, keys);
  };

  return (
    <>
      <DrawerHeader compact title={`Đổi gói · ${sub.orgName ?? sub.orgCode ?? 'Doanh nghiệp'}`} onClose={onClose} />
      <DrawerBody>
        <form id="sub-form" onSubmit={submit} className="flex flex-col gap-4 py-4">
          <p className="text-sm tabular-nums text-slate-500">
            Đang dùng {used.users.toLocaleString('vi-VN')} người, {used.projects.toLocaleString('vi-VN')} dự án.
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Gói dịch vụ</legend>
            {plans
              .filter((p) => p.active || p.id === sub.planId)
              .map((p) => {
                const selected = String(p.id) === planId;
                const users = capFor(p, 'hr');
                const projects = capFor(p, 'project');
                const doc = capFor(p, 'doc');
                const short = [
                  users !== null && used.users > users ? `${used.users - users} người` : null,
                  projects !== null && used.projects > projects ? `${used.projects - projects} dự án` : null,
                ].filter(Boolean);
                const month = priceOf(p, 'm');
                return (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-control border px-3 py-2.5 ${selected ? 'border-primary bg-primary/5' : 'border-slate-200 md:hover:bg-slate-50'}`}
                  >
                    <input type="radio" name="plan" value={p.id} checked={selected} onChange={() => setPlanId(String(p.id))} className="size-4 flex-none accent-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-900">
                        {p.name}
                        {p.id === sub.planId && <Tag>Đang dùng</Tag>}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {[
                          ...(users === null && projects === null ? ['Không giới hạn người, dự án'] : [capText(users, 'người'), capText(projects, 'dự án')]),
                          doc === null ? 'không giới hạn lưu trữ' : capText(doc, 'GB'),
                        ].join(' · ')}
                      </span>
                      {short.length > 0 && <span className="block text-xs text-red-700">Thiếu chỗ cho {short.join(', ')}</span>}
                    </span>
                    <span className="flex-none text-right text-sm tabular-nums text-slate-900">
                      {month ? priceText(month) : 'Miễn phí'}
                      {!!month && <span className="block text-xs text-slate-500">mỗi tháng</span>}
                    </span>
                  </label>
                );
              })}
          </fieldset>

          {!free && (
            <>
              <Choice
                label="Chu kỳ mua"
                value={cycle}
                onChange={setCycle}
                options={CYCLES.map((c) => ({ value: c.value, label: c.value === 'm' ? 'Tháng' : c.label }))}
              />
              <Choice
                label="Cách mua"
                value={retail ? 'retail' : 'full'}
                onChange={(v) => setRetail(v === 'retail')}
                options={[
                  { value: 'full', label: 'Trọn bộ' },
                  { value: 'retail', label: 'Mua lẻ phân hệ' },
                ]}
              />
              <Input label="Hết hạn ngày" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} error={error} fullWidth />
            </>
          )}
          {endsTrial && (
            <p role="status" className="text-sm text-amber-700">
              Lưu thay đổi này sẽ kết thúc dùng thử.
            </p>
          )}

          {!free && retail && plan && (
            <>
              <RetailModules
                tier={plan.code}
                cycle={cycle as PricingCycle}
                value={picked}
                onChange={(v) => {
                  setPicked(v);
                  setModuleError('');
                }}
              />
              {moduleError && (
                <p role="alert" className="text-sm text-red-700">
                  {moduleError}
                </p>
              )}
            </>
          )}
        </form>
        <div className="pb-4">
          <OrgAddons orgId={sub.orgId} edits={addonEdits} onEdits={setAddonEdits} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex items-center justify-end gap-2">
          <p className="mr-auto min-w-0 leading-tight">
            <span className="block font-heading text-sm font-semibold tabular-nums text-slate-900">{!free && retail && picked.length === 0 ? 'Chưa chọn phân hệ' : total > 0 ? priceText(total) : 'Miễn phí'}</span>
            <span className="block text-xs text-slate-500">{term}</span>
          </p>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="sub-form" loading={saving}>
            Lưu
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Ngăn đổi gói của một doanh nghiệp: chọn gói, cách mua (trọn bộ / lẻ), mua thêm
export function ChangePlanDrawer({
  sub,
  plans,
  initialPlanId,
  isOpen,
  onClose,
}: {
  sub: OrgSubscription;
  plans: PricingPlan[];
  initialPlanId?: number;
  isOpen: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const change = useMutation({
    mutationFn: async (v: {
      sub: OrgSubscription;
      planId: number;
      cycle: PricingCycle | null;
      expiresAt: string | null;
      addonEdits: Record<number, number>;
      moduleKeys: string[];
    }) => {
      const orgId = v.sub.orgId;
      // Mục mua thêm = đã lưu + phần vừa sửa; đổi gói mở đăng ký mới nên phải gán lại sang đăng ký mới
      const saved = await qc.fetchQuery({ queryKey: orgAddonsKey(orgId), queryFn: () => getOrgSubscriptionAddons(orgId), staleTime: 0 });
      const merged = new Map(saved.map((a) => [a.addonId, a.quantity]));
      Object.entries(v.addonEdits).forEach(([id, q]) => (q > 0 ? merged.set(Number(id), q) : merged.delete(Number(id))));
      const items = [...merged].map(([addonId, quantity]) => ({ addonId, quantity }));
      const planChanged = changesPlan(v.sub, v.planId, v.cycle, v.expiresAt, v.moduleKeys);
      if (planChanged) await changeOrgSubscription(orgId, { planId: v.planId, cycle: v.cycle, expiresAt: v.expiresAt, moduleKeys: v.moduleKeys });
      if (items.length > 0 || Object.keys(v.addonEdits).length > 0) await setOrgSubscriptionAddons(orgId, items);
    },
    onSuccess: () => {
      toast.success('Đã cập nhật gói');
      qc.invalidateQueries({ queryKey: ['pricing'] });
      qc.invalidateQueries({ queryKey: ['platform-orgs'] });
      onClose();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={sub.orgName ?? 'Gói của doanh nghiệp'}>
      {isOpen && (
        <ChangeForm
          sub={sub}
          plans={plans}
          initialPlanId={initialPlanId}
          saving={change.isPending}
          onClose={onClose}
          onSave={(planId, cycle, expiresAt, addonEdits, moduleKeys) => change.mutate({ sub, planId, cycle, expiresAt, addonEdits, moduleKeys })}
        />
      )}
    </Drawer>
  );
}
