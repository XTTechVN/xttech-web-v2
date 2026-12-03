'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeading, Tabs, Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { SAMPLE_PLANS, SAMPLE_SUBSCRIPTIONS, limitText, priceText, type OrgSubscription, type Plan } from './_components/plan-data';
import { PlanDrawer } from './_components/plan-drawer';
import { AddonsTab, RetailTab } from './_components/price-tabs';
import { SubscriptionsTab } from './_components/subscriptions-tab';

const TABS = [
  { value: 'plans', label: 'Gói combo' },
  { value: 'retail', label: 'Giá lẻ phân hệ' },
  { value: 'addons', label: 'Mua thêm' },
  { value: 'orgs', label: 'Doanh nghiệp đang dùng' },
] as const;

const StatusTag = ({ p }: { p: Plan }) => <Tag tone={p.active ? 'green' : 'slate'}>{p.active ? 'Đang bán' : 'Ngừng bán'}</Tag>;

// Bản mẫu: bảng giá XT Tech (Cu, Ag, Au, Pt). Chưa có API, dữ liệu chỉ nằm trong trang này.
export default function PlatformPlansPage() {
  const [plans, setPlans] = useState<Plan[]>(SAMPLE_PLANS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('plans');
  const [subs, setSubs] = useState<OrgSubscription[]>(SAMPLE_SUBSCRIPTIONS);
  const selected = plans.find((p) => p.id === selectedId) ?? null;
  const orgCount = (id: number) => subs.filter((s) => s.planId === id).length;

  const save = (p: Plan) => {
    setPlans((list) => list.map((x) => (x.id === p.id ? p : x)));
    toast.success('Đã lưu gói (bản mẫu, chưa ghi lên máy chủ)');
  };
  const changeSub = (orgId: number, planId: number, expiresAt: string) => {
    setSubs((list) => list.map((x) => (x.orgId === orgId ? { ...x, planId, expiresAt } : x)));
    toast.success('Đã cập nhật gói (bản mẫu, chưa ghi lên máy chủ)');
  };

  const columns: Column<Plan>[] = [
    {
      key: 'name',
      header: 'Gói',
      render: (p) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-slate-900">{p.name}</span>
          <span className="block truncate text-xs text-slate-500">{p.description}</span>
        </span>
      ),
    },
    { key: 'm', header: 'Giá tháng', className: 'tabular-nums', render: (p) => priceText(p.price.m) },
    { key: 'y1', header: '1 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(p.price.y1) },
    { key: 'y2', header: '2 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(p.price.y2) },
    { key: 'y3', header: '3 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(p.price.y3) },
    { key: 'users', header: 'Người dùng', className: 'tabular-nums', render: (p) => limitText(p.caps.users) },
    { key: 'orgs', header: 'Doanh nghiệp', className: 'tabular-nums', render: (p) => orgCount(p.id) },
    { key: 'status', header: 'Trạng thái', render: (p) => <StatusTag p={p} /> },
  ];

  return (
    <div className="p-4 md:p-6">
      <PageHeading title="Gói dịch vụ" description="Bảng giá XT Tech: gói combo, giá lẻ từng phân hệ và gói mua thêm." />

      <p className="mb-4 rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Bản mẫu giao diện: dữ liệu minh họa, chưa lưu lên máy chủ. Tải lại trang sẽ về dữ liệu ban đầu.
      </p>

      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} label="Quản lý gói" className="mb-4 !px-0" />

      {tab === 'orgs' && <SubscriptionsTab subs={subs} plans={plans} onChange={changeSub} />}
      {tab === 'retail' && <RetailTab plans={plans} />}
      {tab === 'addons' && <AddonsTab />}
      {tab === 'plans' && (
        <DataTable
          caption="Gói combo"
          rows={plans}
          rowKey={(p) => p.id}
          columns={columns}
          onOpen={(p) => setSelectedId(p.id)}
          card={(p) => (
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-slate-900">{p.name}</p>
                <StatusTag p={p} />
              </div>
              <p className="text-sm tabular-nums text-slate-700">{priceText(p.price.m)}{p.price.m > 0 && ' / tháng'}</p>
              <p className="truncate text-xs text-slate-500">
                {limitText(p.caps.users, 'người')} · {limitText(p.caps.projects, 'dự án')} · {limitText(p.caps.storageGb, 'GB')}
              </p>
              <p className="text-xs text-slate-500">{orgCount(p.id)} doanh nghiệp đang dùng</p>
            </div>
          )}
        />
      )}

      <PlanDrawer plan={selected} onClose={() => setSelectedId(null)} onSave={save} />
    </div>
  );
}
