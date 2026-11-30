'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, PageHeading, Tabs, Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { LIMIT_FIELDS, SAMPLE_PLANS, SAMPLE_SUBSCRIPTIONS, limitText, priceText, type OrgSubscription, type Plan } from './_components/plan-data';
import { PlanDrawer } from './_components/plan-drawer';
import { SubscriptionsTab } from './_components/subscriptions-tab';

const TABS = [
  { value: 'plans', label: 'Danh sách gói' },
  { value: 'orgs', label: 'Doanh nghiệp đang dùng' },
] as const;

const StatusTag = ({ p }: { p: Plan }) => <Tag tone={p.active ? 'green' : 'slate'}>{p.active ? 'Đang bán' : 'Ngừng bán'}</Tag>;

// Bản mẫu: quản lý gói bán cho doanh nghiệp. Chưa có API, dữ liệu chỉ nằm trong trang này.
export default function PlatformPlansPage() {
  const [plans, setPlans] = useState<Plan[]>(SAMPLE_PLANS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('plans');
  const [subs, setSubs] = useState<OrgSubscription[]>(SAMPLE_SUBSCRIPTIONS);
  const selected = plans.find((p) => p.id === selectedId) ?? null;

  const save = (p: Plan) => {
    setPlans((list) => (p.id ? list.map((x) => (x.id === p.id ? p : x)) : [...list, { ...p, id: Math.max(0, ...list.map((x) => x.id)) + 1 }]));
    toast.success('Đã lưu gói (bản mẫu, chưa ghi lên máy chủ)');
  };
  const changeSub = (orgId: number, planId: number, expiresAt: string) => {
    setSubs((list) => list.map((x) => (x.orgId === orgId ? { ...x, planId, expiresAt, status: 'active' } : x)));
    toast.success('Đã cập nhật gói (bản mẫu, chưa ghi lên máy chủ)');
  };
  const closeDrawer = () => {
    setSelectedId(null);
    setAdding(false);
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
    { key: 'price', header: 'Giá mỗi tháng', className: 'tabular-nums', render: (p) => priceText(p.priceMonthly) },
    ...LIMIT_FIELDS.map((f) => ({
      key: f.key,
      header: f.label,
      className: 'tabular-nums',
      wide: f.key !== 'users',
      render: (p: Plan) => limitText(p.limits[f.key]),
    })),
    { key: 'orgs', header: 'Doanh nghiệp', className: 'tabular-nums', render: (p) => p.orgCount },
    { key: 'status', header: 'Trạng thái', render: (p) => <StatusTag p={p} /> },
  ];

  return (
    <div className="p-4 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <PageHeading title="Gói dịch vụ" description="Các gói bán cho doanh nghiệp, mỗi gói có hạn mức riêng." />
        {tab === 'plans' && (
          <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setAdding(true)}>
            Thêm gói
          </Button>
        )}
      </div>

      <p className="mb-4 rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Bản mẫu giao diện: dữ liệu minh họa, chưa lưu lên máy chủ. Tải lại trang sẽ về dữ liệu ban đầu.
      </p>

      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} label="Quản lý gói" className="mb-4 !px-0" />

      {tab === 'orgs' ? (
        <SubscriptionsTab subs={subs} plans={plans} onChange={changeSub} />
      ) : (
        <DataTable
          caption="Gói dịch vụ"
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
              <p className="text-sm tabular-nums text-slate-700">{priceText(p.priceMonthly)} / tháng</p>
              <p className="truncate text-xs text-slate-500">
                {limitText(p.limits.users, 'người')} · {limitText(p.limits.projects, 'dự án')} · {limitText(p.limits.storageGb, 'GB')}
              </p>
              <p className="text-xs text-slate-500">{p.orgCount} doanh nghiệp đang dùng</p>
            </div>
          )}
        />
      )}

      <PlanDrawer plan={selected} isOpen={!!selected || adding} onClose={closeDrawer} onSave={save} />
    </div>
  );
}
