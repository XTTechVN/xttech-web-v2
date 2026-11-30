'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, Select, Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { TabState } from '@/components-remake/tab-state';
import { LIMIT_FIELDS, SUB_STATUS, limitText, type OrgSubscription, type Plan } from './plan-data';

interface Props {
  subs: OrgSubscription[];
  plans: Plan[];
  onChange: (orgId: number, planId: number, expiresAt: string) => void;
}

const dateText = (iso: string) => iso.split('-').reverse().join('/');
const USAGE_KEYS = ['users', 'projects', 'storageGb'] as const;

function ChangeDrawer({
  sub,
  plans,
  onClose,
  onSave,
}: {
  sub: OrgSubscription | null;
  plans: Plan[];
  onClose: () => void;
  onSave: Props['onChange'];
}) {
  return (
    <Drawer isOpen={!!sub} onClose={onClose} label={sub?.orgName ?? 'Gói của doanh nghiệp'}>
      {sub && <ChangeForm key={sub.orgId} sub={sub} plans={plans} onClose={onClose} onSave={onSave} />}
    </Drawer>
  );
}

function ChangeForm({ sub, plans, onClose, onSave }: { sub: OrgSubscription; plans: Plan[]; onClose: () => void; onSave: Props['onChange'] }) {
  const [planId, setPlanId] = useState(String(sub.planId));
  const [expiresAt, setExpiresAt] = useState(sub.expiresAt);
  const [error, setError] = useState('');
  const plan = plans.find((p) => String(p.id) === planId);
  const over = plan ? USAGE_KEYS.filter((k) => plan.limits[k] !== null && sub.usage[k] > (plan.limits[k] as number)) : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expiresAt) return setError('Chọn ngày hết hạn.');
    onSave(sub.orgId, Number(planId), expiresAt);
    onClose();
  };

  return (
    <>
      <DrawerHeader compact title={sub.orgName} onClose={onClose} />
      <DrawerBody>
        <form id="sub-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <DrawerSection>
            <dl className="flex flex-col gap-3">
              <InfoRow label="Mã doanh nghiệp">{sub.orgCode}</InfoRow>
              <InfoRow label="Trạng thái">
                <Tag tone={SUB_STATUS[sub.status].tone}>{SUB_STATUS[sub.status].label}</Tag>
              </InfoRow>
            </dl>
          </DrawerSection>

          <DrawerSection title="Đang dùng so với hạn mức của gói mới">
            <dl className="flex flex-col gap-3">
              {LIMIT_FIELDS.filter((f) => f.key !== 'roles').map((f) => {
                const key = f.key as (typeof USAGE_KEYS)[number];
                const isOver = over.includes(key);
                return (
                  <InfoRow key={f.key} label={f.label}>
                    <span className={isOver ? 'font-medium text-red-700' : undefined}>
                      {sub.usage[key].toLocaleString('vi-VN')} / {plan ? limitText(plan.limits[key]) : '—'}
                    </span>
                  </InfoRow>
                );
              })}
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
              side
              options={plans
                .filter((p) => p.active || p.id === sub.planId)
                .map((p) => ({ value: String(p.id), label: p.name, hint: `${p.priceMonthly.toLocaleString('vi-VN')} đ / tháng` }))}
            />
            <Input label="Hết hạn ngày" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} error={error} fullWidth />
          </DrawerSection>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="sub-form" className="flex-1 md:flex-none">
            Lưu thay đổi
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Gói đang gán cho từng doanh nghiệp: xem mức dùng, đổi gói, gia hạn
export function SubscriptionsTab({ subs, plans, onChange }: Props) {
  const [planFilter, setPlanFilter] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const planName = (id: number) => plans.find((p) => p.id === id)?.name ?? '—';
  const rows = subs.filter((s) => !planFilter || String(s.planId) === planFilter);
  const open = subs.find((s) => s.orgId === openId) ?? null;
  const usersLimit = (s: OrgSubscription) => plans.find((p) => p.id === s.planId)?.limits.users ?? null;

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
    { key: 'plan', header: 'Gói', render: (s) => <Tag tone="blue">{planName(s.planId)}</Tag> },
    { key: 'users', header: 'Người dùng', className: 'tabular-nums', wide: true, render: (s) => `${s.usage.users} / ${limitText(usersLimit(s))}` },
    { key: 'exp', header: 'Hết hạn', className: 'tabular-nums', render: (s) => dateText(s.expiresAt) },
    { key: 'status', header: 'Trạng thái', render: (s) => <Tag tone={SUB_STATUS[s.status].tone}>{SUB_STATUS[s.status].label}</Tag> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-xs">
        <Select
          label="Lọc theo gói"
          value={planFilter}
          onChange={setPlanFilter}
          clearLabel="Tất cả gói"
          options={plans.map((p) => ({ value: String(p.id), label: p.name }))}
        />
      </div>
      <TabState loading={false} empty={rows.length === 0} emptyText="Không có doanh nghiệp nào dùng gói này.">
        <DataTable
          caption="Gói của doanh nghiệp"
          rows={rows}
          rowKey={(s) => s.orgId}
          columns={columns}
          onOpen={(s) => setOpenId(s.orgId)}
          card={(s) => (
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-slate-900">{s.orgName}</p>
                <Tag tone={SUB_STATUS[s.status].tone}>{SUB_STATUS[s.status].label}</Tag>
              </div>
              <div className="flex items-center gap-2">
                <Tag tone="blue">{planName(s.planId)}</Tag>
                <span className="text-xs tabular-nums text-slate-500">Hết hạn {dateText(s.expiresAt)}</span>
              </div>
              <p className="truncate text-xs text-slate-500">
                {s.usage.users} / {limitText(usersLimit(s), 'người')} · {s.orgCode}
              </p>
            </div>
          )}
        />
      </TabState>
      <ChangeDrawer sub={open} plans={plans} onClose={() => setOpenId(null)} onSave={onChange} />
    </div>
  );
}
