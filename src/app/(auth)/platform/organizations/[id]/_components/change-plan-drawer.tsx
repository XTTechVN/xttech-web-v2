'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, Select, Tag } from '@/components-remake';
import { changeOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, setOrgSubscriptionAddons } from '@/actions';
import type { OrgSubscription, PricingCycle, PricingPlan } from '@/types';
import { OrgAddons, orgAddonsKey } from '../../../plans/_components/org-addons';
import { RetailModules } from '../../../plans/_components/retail-modules';
import { CYCLES, dateInput, limitText, priceOf, subCapOf, subTag } from '../../../plans/_components/plan-data';
import { FREE_PLAN_CODE } from '../../../_constants/platform.constants';

const USAGE = [
  { key: 'users', label: 'Người dùng', limitKey: 'hr' },
  { key: 'projects', label: 'Dự án', limitKey: 'project' },
] as const;

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

// Đã dùng hết số người của gói hiện tại: không thêm được người dùng mới
const atUserLimit = (s: OrgSubscription, plans: PricingPlan[]) => {
  const cap = subCapOf(plans, s.planId, s.moduleKeys, 'hr');
  return cap !== null && !!s.usage && s.usage.users >= cap;
};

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
  const over = plan
    ? USAGE.filter((u) => {
        const cap = capFor(plan, u.limitKey);
        return cap !== null && (sub.usage?.[u.key] ?? 0) > cap;
      })
    : [];
  const tag = subTag(sub);
  const endsTrial = sub.isTrial && changesPlan(sub, Number(planId), free ? null : (cycle as PricingCycle), free ? null : expiresAt, keys);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!free && (!expiresAt || new Date(`${expiresAt}T23:59:59`) <= new Date())) return setError('Chọn ngày hết hạn ở tương lai.');
    if (!free && retail && picked.length === 0) return setModuleError('Chọn ít nhất một phân hệ.');
    onSave(Number(planId), free ? null : (cycle as PricingCycle), free ? null : `${expiresAt}T23:59:59+07:00`, addonEdits, keys);
  };

  return (
    <>
      <DrawerHeader compact title={sub.orgName ?? sub.orgCode ?? 'Doanh nghiệp'} onClose={onClose} />
      <DrawerBody>
        <form id="sub-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <DrawerSection>
            <dl className="flex flex-col gap-3">
              <InfoRow label="Mã doanh nghiệp">{sub.orgCode}</InfoRow>
              <InfoRow label="Trạng thái">
                <Tag tone={tag.tone}>{tag.label}</Tag>
                {sub.daysLeft !== null && <span className="ml-2 text-xs text-slate-500">còn {sub.daysLeft} ngày</span>}
              </InfoRow>
              {atUserLimit(sub, plans) && (
                <InfoRow label="Người dùng">
                  <Tag tone="amber">Đã tối đa người dùng</Tag>
                  <span className="mt-1 block text-xs text-slate-500">Không thêm được người dùng mới. Đổi sang gói cao hơn để thêm.</span>
                </InfoRow>
              )}
            </dl>
          </DrawerSection>

          <DrawerSection title="Đang dùng so với hạn mức của gói mới">
            <dl className="flex flex-col gap-3">
              {USAGE.map((u) => (
                <InfoRow key={u.key} label={u.label}>
                  <span className={over.includes(u) ? 'font-medium text-red-700' : undefined}>
                    {(sub.usage?.[u.key] ?? 0).toLocaleString('vi-VN')} / {plan ? limitText(capFor(plan, u.limitKey)) : '—'}
                  </span>
                </InfoRow>
              ))}
            </dl>
            {over.length > 0 && (
              <p className="text-sm text-red-700">
                Mức dùng hiện tại vượt hạn mức gói này. Doanh nghiệp sẽ không thêm được mới cho tới khi giảm bớt.
              </p>
            )}
          </DrawerSection>

          <DrawerSection title="Gói và thời hạn">
            <Select
              label="Gói dịch vụ"
              value={planId}
              onChange={setPlanId}
              options={plans
                .filter((p) => p.active || p.id === sub.planId)
                .map((p) => ({
                  value: String(p.id),
                  label: p.name,
                  hint: priceOf(p, 'm') ? `${priceOf(p, 'm').toLocaleString('vi-VN')} đ / tháng` : 'Miễn phí',
                }))}
            />
            {free ? (
              <p className="text-sm text-slate-600">Gói miễn phí không có ngày hết hạn.</p>
            ) : (
              <>
                <Select label="Chu kỳ mua" value={cycle} onChange={setCycle} options={CYCLES.map((c) => ({ value: c.value, label: c.label }))} />
                <Input label="Hết hạn ngày" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} error={error} fullWidth />
                <Select
                  label="Cách mua"
                  value={retail ? 'retail' : 'full'}
                  onChange={(v) => setRetail(v === 'retail')}
                  options={[
                    { value: 'full', label: 'Trọn bộ' },
                    { value: 'retail', label: 'Mua lẻ phân hệ' },
                  ]}
                />
              </>
            )}
            {endsTrial && (
              <p role="status" className="text-sm text-amber-700">
                Lưu thay đổi này sẽ kết thúc dùng thử.
              </p>
            )}
          </DrawerSection>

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
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="sub-form" loading={saving} className="flex-1 md:flex-none">
            Lưu thay đổi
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
