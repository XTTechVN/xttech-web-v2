'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { Button, PageHeading, SearchField, Tabs, Tag } from '@/components-remake';
import { TabState } from '@/components-remake/tab-state';
import { DataTable, type Column } from '@/components-remake/data-table';
import { useDebounce } from '@/hooks';
import { createPricingPlan, getPlatformOrganizations, getPricingModules, getPricingPlans, updatePricingPlan } from '@/actions';
import type { PricingPlan, PricingPlanInput } from '@/types';
import { ListState } from '../_components/states';
import { StatCards } from '../_components/charts/stat-cards';
import { orgStats } from '../_utils/org-stats';
import { NEW_PLAN, capOf, limitText, priceOf, priceText } from './_components/plan-data';
import { PlanDrawer } from './_components/plan-drawer';
import { AddonsTab } from './_components/addons-tab';
import { RetailTab } from './_components/retail-tab';
import { TrialSettings } from './_components/trial-settings';
import { PriceListTab } from './_components/price-list-tab';

const TABS = [
  { value: 'plans', label: 'Gói combo' },
  { value: 'retail', label: 'Mua lẻ' },
  { value: 'addons', label: 'Mua thêm' },
  { value: 'price-list', label: 'Bảng giá chuẩn' },
] as const;

const StatusTag = ({ p }: { p: PricingPlan }) => <Tag tone={p.active ? 'green' : 'slate'}>{p.active ? 'Đang bán' : 'Ngừng bán'}</Tag>;

// Bảng giá XT Tech lấy từ API /platform (gói, giá lẻ, mua thêm, đăng ký của doanh nghiệp)
export default function PlatformPlansPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const term = useDebounce(search.trim().toLowerCase(), 300);
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('plans');
  const plansQ = useQuery({ queryKey: ['pricing', 'plans'], queryFn: getPricingPlans });
  const orgsQ = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const [now] = useState(() => Date.now());
  const stats = orgsQ.data ? orgStats(orgsQ.data, now) : null;
  const modulesQ = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const plans = plansQ.data ?? [];
  const shown = term ? plans.filter((p) => [p.name, p.code, p.description].some((t) => t.toLowerCase().includes(term))) : plans;
  const selected = creating ? NEW_PLAN : (plans.find((p) => p.id === selectedId) ?? null);

  const savePlan = useMutation({
    mutationFn: (v: { id: number; data: PricingPlanInput }) => (v.id === 0 ? createPricingPlan(v.data) : updatePricingPlan(v.id, v.data)),
  });
  const save = async (id: number, data: PricingPlanInput) => {
    try {
      await savePlan.mutateAsync({ id, data });
      await qc.invalidateQueries({ queryKey: ['pricing'] });
      toast.success(id === 0 ? 'Đã tạo gói' : 'Đã lưu gói');
      return true;
    } catch (e) {
      toast.error((e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau');
      return false;
    }
  };

  const columns: Column<PricingPlan>[] = [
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
    { key: 'm', header: 'Theo tháng', className: 'tabular-nums', render: (p) => priceText(priceOf(p, 'm')) },
    { key: 'y1', header: '1 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(priceOf(p, 'y1')) },
    { key: 'y2', header: '2 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(priceOf(p, 'y2')) },
    { key: 'y3', header: '3 năm', className: 'tabular-nums', wide: true, render: (p) => priceText(priceOf(p, 'y3')) },
    { key: 'users', header: 'Số người', className: 'tabular-nums', render: (p) => limitText(capOf(p, 'hr')) },
    { key: 'orgs', header: 'Đang dùng', className: 'tabular-nums', render: (p) => p.orgCount },
    { key: 'status', header: 'Trạng thái', render: (p) => <StatusTag p={p} /> },
  ];

  return (
    <div className="p-4 md:p-6">
      <PageHeading eyebrow="Doanh thu" title="Gói dịch vụ" description="Cài giá gói combo, mua lẻ và mua thêm. Muốn đổi gói cho doanh nghiệp, vào mục Doanh nghiệp." />

      {stats && plansQ.data && (
        <div className="mb-4">
          <StatCards
            items={[
              { label: 'Gói combo đang bán', value: plans.filter((p) => p.active).length, unit: 'gói' },
              { label: 'Đang trả phí', value: stats.paid, unit: 'doanh nghiệp' },
              { label: 'Đang dùng thử', value: stats.trial, unit: 'doanh nghiệp' },
              { label: 'Sắp hết hạn', value: stats.expiring.length, unit: 'trong 30 ngày' },
            ]}
          />
        </div>
      )}

      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} label="Quản lý gói" className="mb-4 !px-0" />

      {tab === 'plans' && plans.length > 0 && (
        <div className="mb-4 flex items-center gap-2">
          <SearchField value={search} onChange={setSearch} label="Tìm gói" placeholder="Tên hoặc mã gói" />
          <div className="ml-auto flex flex-none items-center gap-2">
            <TrialSettings plans={plans} />
            <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setCreating(true)}>
              Thêm gói
            </Button>
          </div>
        </div>
      )}
      {tab === 'retail' && <RetailTab plans={plans} />}
      {tab === 'addons' && <AddonsTab />}
      {tab === 'price-list' && <PriceListTab plans={plans} loading={plansQ.isLoading} error={plansQ.isError} onRetry={() => plansQ.refetch()} />}
      {tab === 'plans' &&
        (plansQ.isLoading ? (
          <ListState kind="loading" />
        ) : plansQ.isError ? (
          <ListState kind="error" onRetry={() => plansQ.refetch()} />
        ) : (
          <TabState loading={false} empty={shown.length === 0} emptyText="Không có gói nào khớp.">
            <DataTable
              caption="Gói combo"
              rows={shown}
              rowKey={(p) => p.id}
              columns={columns}
              onOpen={(p) => setSelectedId(p.id)}
              card={(p) => (
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium text-slate-900">{p.name}</p>
                    <StatusTag p={p} />
                  </div>
                  <p className="text-sm tabular-nums text-slate-700">
                    {priceText(priceOf(p, 'm'))}
                    {priceOf(p, 'm') > 0 && ' / tháng'}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {limitText(capOf(p, 'hr'), 'người')} · {limitText(capOf(p, 'project'), 'dự án')} · {limitText(capOf(p, 'doc'), 'GB')}
                  </p>
                  <p className="text-xs text-slate-500">{p.orgCount} doanh nghiệp đang dùng</p>
                </div>
              )}
            />
          </TabState>
        ))}

      <PlanDrawer
        plan={selected}
        modules={modulesQ.data ?? []}
        saving={savePlan.isPending}
        onClose={() => {
          setSelectedId(null);
          setCreating(false);
        }}
        onSave={save}
      />
    </div>
  );
}
