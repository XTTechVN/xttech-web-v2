'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Input } from '@/components';
import {
  Button,
  Chip,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
  FilterDrawer,
  InfoRow,
  SearchField,
  Select,
  Tag,
} from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { TabState } from '@/components-remake/tab-state';
import { useDebounce } from '@/hooks';
import { changeOrgSubscription, getOrgSubscriptionAddons, getPricingAddons, getPlatformSubscriptions, setOrgSubscriptionAddons } from '@/actions';
import type { OrgSubscription, PricingCycle, PricingPlan } from '@/types';
import { ListState, LoadMore } from '../../_components/states';
import { OrgAddons, orgAddonsKey } from './org-addons';
import { CYCLES, capOf, dateInput, dateText, limitText, priceOf, subTag } from './plan-data';
import { FREE_PLAN_CODE } from '../../_constants/platform.constants';

const PAGE = 20;

const USAGE = [
  { key: 'users', label: 'Người dùng', limitKey: 'hr' },
  { key: 'projects', label: 'Dự án', limitKey: 'project' },
] as const;

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

// Đã dùng hết số người của gói hiện tại: không thêm được người dùng mới
const atUserLimit = (s: OrgSubscription, plans: PricingPlan[]) => {
  const cap = capOf(plans.find((p) => p.id === s.planId) ?? ({ limits: [] } as unknown as PricingPlan), 'hr');
  return cap !== null && !!s.usage && s.usage.users >= cap;
};

function ChangeForm({
  sub,
  plans,
  saving,
  onClose,
  onSave,
}: {
  sub: OrgSubscription;
  plans: PricingPlan[];
  saving: boolean;
  onClose: () => void;
  onSave: (planId: number, cycle: PricingCycle | null, expiresAt: string | null, addonEdits: Record<number, number>) => void;
}) {
  const [planId, setPlanId] = useState(String(sub.planId));
  const [cycle, setCycle] = useState<string>(sub.cycle ?? 'y1');
  const [expiresAt, setExpiresAt] = useState(dateInput(sub.expiresAt));
  const [error, setError] = useState('');
  const plan = plans.find((p) => String(p.id) === planId);
  // mua thêm đi theo doanh nghiệp: hạn mức = hạn mức gói chọn + phần mua thêm (đã lưu, cộng phần đang sửa)
  const [addonEdits, setAddonEdits] = useState<Record<number, number>>({});
  const addons = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });
  const savedAddons = useQuery({ queryKey: orgAddonsKey(sub.orgId), queryFn: () => getOrgSubscriptionAddons(sub.orgId) });
  const capFor = (p: PricingPlan, key: string) => {
    const base = capOf(p, key);
    if (base === null) return null;
    const extra = (addons.data ?? [])
      .filter((a) => a.limitKey === key)
      .reduce((s, a) => s + a.quantity * (addonEdits[a.id] ?? savedAddons.data?.find((c) => c.addonId === a.id)?.quantity ?? 0), 0);
    return base + extra;
  };
  const free = plan?.code === FREE_PLAN_CODE;
  const over = plan
    ? USAGE.filter((u) => {
        const cap = capFor(plan, u.limitKey);
        return cap !== null && (sub.usage?.[u.key] ?? 0) > cap;
      })
    : [];
  const tag = subTag(sub);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!free && (!expiresAt || new Date(`${expiresAt}T23:59:59`) <= new Date())) return setError('Chọn ngày hết hạn ở tương lai.');
    onSave(Number(planId), free ? null : (cycle as PricingCycle), free ? null : `${expiresAt}T23:59:59+07:00`, addonEdits);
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
              </>
            )}
          </DrawerSection>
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

function StatusTags({ s, plans }: { s: OrgSubscription; plans: PricingPlan[] }) {
  const t = subTag(s);
  return (
    <span className="flex flex-wrap gap-1">
      <Tag tone={t.tone}>{t.label}</Tag>
      {atUserLimit(s, plans) && <Tag tone="amber">Đã tối đa người dùng</Tag>}
    </span>
  );
}

// Gói đang gán cho từng doanh nghiệp: xem mức dùng, đổi gói, gia hạn
export function SubscriptionsTab({ plans }: { plans: PricingPlan[] }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<number | null>(null);
  const term = useDebounce(search.trim(), 300);
  const pickPlan = (id: string) => {
    setPlanFilter(id);
    setLimit(PAGE);
  };
  const planChips = (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-slate-900">Gói dịch vụ</p>
      <div className="flex flex-col gap-2">
        <Chip selected={!planFilter} className="w-full text-left" onClick={() => pickPlan('')}>
          Tất cả
        </Chip>
        {plans.map((p) => (
          <Chip key={p.id} selected={planFilter === String(p.id)} className="w-full text-left" onClick={() => pickPlan(String(p.id))}>
            {p.name}
          </Chip>
        ))}
      </div>
    </div>
  );

  const list = useQuery({
    queryKey: ['pricing', 'subscriptions', term, planFilter, limit],
    queryFn: () => getPlatformSubscriptions({ search: term || undefined, planId: planFilter ? Number(planFilter) : undefined, limit }),
    placeholderData: (prev) => prev,
  });
  const rows = list.data?.items ?? [];
  const total = list.data?.meta.total ?? rows.length;
  const open = rows.find((s) => s.orgId === openId) ?? null;

  const change = useMutation({
    mutationFn: async (v: {
      sub: OrgSubscription;
      planId: number;
      cycle: PricingCycle | null;
      expiresAt: string | null;
      addonEdits: Record<number, number>;
    }) => {
      const orgId = v.sub.orgId;
      // Mục mua thêm = đã lưu + phần vừa sửa; đổi gói mở đăng ký mới nên phải gán lại sang đăng ký mới
      const saved = await qc.fetchQuery({ queryKey: orgAddonsKey(orgId), queryFn: () => getOrgSubscriptionAddons(orgId), staleTime: 0 });
      const merged = new Map(saved.map((a) => [a.addonId, a.quantity]));
      Object.entries(v.addonEdits).forEach(([id, q]) => (q > 0 ? merged.set(Number(id), q) : merged.delete(Number(id))));
      const items = [...merged].map(([addonId, quantity]) => ({ addonId, quantity }));
      const planChanged =
        v.planId !== v.sub.planId || v.cycle !== v.sub.cycle || (v.expiresAt?.slice(0, 10) ?? null) !== (v.sub.expiresAt?.slice(0, 10) ?? null);
      if (planChanged) await changeOrgSubscription(orgId, { planId: v.planId, cycle: v.cycle, expiresAt: v.expiresAt });
      if (items.length > 0 || Object.keys(v.addonEdits).length > 0) await setOrgSubscriptionAddons(orgId, items);
    },
    onSuccess: () => {
      toast.success('Đã cập nhật gói');
      qc.invalidateQueries({ queryKey: ['pricing'] });
      setOpenId(null);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const planName = (s: OrgSubscription) => s.planName;
  const usersText = (s: OrgSubscription) =>
    `${s.usage?.users ?? 0} / ${limitText(capOf(plans.find((p) => p.id === s.planId) ?? ({ limits: [] } as unknown as PricingPlan), 'hr'))}`;

  const columns: Column<OrgSubscription>[] = [
    {
      key: 'org',
      header: 'Doanh nghiệp',
      className: 'max-w-72',
      render: (s) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-slate-900">{s.orgName}</span>
          <span className="block truncate text-xs text-slate-500">{s.orgCode}</span>
        </span>
      ),
    },
    { key: 'plan', header: 'Gói', render: (s) => <Tag tone="blue">{planName(s)}</Tag> },
    { key: 'users', header: 'Người dùng', className: 'tabular-nums', wide: true, render: usersText },
    { key: 'exp', header: 'Hết hạn', className: 'tabular-nums', render: (s) => dateText(s.expiresAt) },
    { key: 'status', header: 'Trạng thái', render: (s) => <StatusTags s={s} plans={plans} /> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <SearchField
          value={search}
          onChange={(v) => {
            setSearch(v);
            setLimit(PAGE);
          }}
          label="Tìm doanh nghiệp"
          placeholder="Tên hoặc mã doanh nghiệp"
        />
        <div className="ml-auto flex flex-none items-center">
          <FilterDrawer
            groups={[]}
            value={{}}
            onChange={() => {}}
            extra={{ node: planChips, count: planFilter ? 1 : 0, onReset: () => pickPlan('') }}
          />
        </div>
      </div>
      {list.isLoading ? (
        <ListState kind="loading" />
      ) : list.isError ? (
        <ListState kind="error" onRetry={() => list.refetch()} />
      ) : (
        <TabState
          loading={false}
          empty={rows.length === 0}
          emptyText={term || planFilter ? 'Không có doanh nghiệp nào khớp.' : 'Chưa có doanh nghiệp nào.'}
        >
          <DataTable
            caption="Gói của doanh nghiệp"
            rows={rows}
            rowKey={(s) => s.orgId}
            columns={columns}
            onOpen={(s) => setOpenId(s.orgId)}
            card={(s) => {
              const t = subTag(s);
              return (
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium text-slate-900">{s.orgName}</p>
                    <Tag tone={t.tone}>{t.label}</Tag>
                  </div>
                  {atUserLimit(s, plans) && <Tag tone="amber">Đã tối đa người dùng</Tag>}
                  <div className="flex items-center gap-2">
                    <Tag tone="blue">{planName(s)}</Tag>
                    <span className="text-xs tabular-nums text-slate-500">Hết hạn {dateText(s.expiresAt)}</span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {usersText(s)} người · {s.orgCode}
                  </p>
                </div>
              );
            }}
          />
        </TabState>
      )}
      {total > PAGE && <LoadMore visible={rows.length} total={total} loading={list.isFetching} onClick={() => setLimit((l) => l + PAGE)} />}
      <Drawer isOpen={!!open} onClose={() => setOpenId(null)} label={open?.orgName ?? 'Gói của doanh nghiệp'}>
        {open && (
          <ChangeForm
            key={open.orgId}
            sub={open}
            plans={plans}
            saving={change.isPending}
            onClose={() => setOpenId(null)}
            onSave={(planId, cycle, expiresAt, addonEdits) => change.mutate({ sub: open, planId, cycle, expiresAt, addonEdits })}
          />
        )}
      </Drawer>
    </div>
  );
}
