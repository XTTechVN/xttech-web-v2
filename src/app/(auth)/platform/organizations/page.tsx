'use client';

import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { PageHeading, Tabs, Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { getPlatformOrganizations } from '@/actions';
import type { PlatformOrganization } from '@/types';
import { ListState } from '../_components/states';
import { SearchBox } from '../_components/search-box';
import { OrgRail } from './_components/org-rail';
import { ORG_TABS, type OrgTab } from '../_constants/platform.constants';
import { matchTab, orgStats } from '../_utils/org-stats';

const statusTag = (o: PlatformOrganization) => (
  <Tag tone={o.status === 'active' ? 'green' : 'red'}>{o.status === 'active' ? 'Hoạt động' : 'Ngưng hoạt động'}</Tag>
);

// Gói đang dùng; dùng thử có thêm nhãn riêng
const planTag = (o: PlatformOrganization) =>
  o.planName ? (
    <span className="flex flex-wrap items-center gap-1">
      <Tag tone="blue">{o.planName}</Tag>
      {o.subscriptionStatus === 'trial' && <Tag tone="amber">Dùng thử</Tag>}
    </span>
  ) : (
    <span className="text-slate-400">—</span>
  );

type SortKey = 'name' | 'code' | 'kind' | 'plan' | 'users' | 'createdAt' | 'status';

// Giá trị để so sánh theo từng cột; chuỗi so theo tiếng Việt
const SORT_VALUE: Record<SortKey, (o: PlatformOrganization) => string | number> = {
  name: (o) => o.name,
  code: (o) => o.code,
  kind: (o) => o.kind,
  plan: (o) => o.planName ?? '',
  users: (o) => o.userCount,
  createdAt: (o) => new Date(o.createdAt).getTime(),
  status: (o) => o.status,
};

const dateText = (o: PlatformOrganization) => new Date(o.createdAt).toLocaleDateString('vi-VN');

const COLUMNS: Column<PlatformOrganization>[] = [
  {
    key: 'name',
    header: 'Doanh nghiệp',
    sortable: true,
    className: 'max-w-72',
    render: (o) => <span className="block truncate font-medium text-slate-900">{o.name}</span>,
  },
  { key: 'code', header: 'Mã', sortable: true, render: (o) => o.code },
  { key: 'kind', header: 'Loại', wide: true, sortable: true, render: (o) => o.kind },
  { key: 'plan', header: 'Gói dịch vụ', sortable: true, render: planTag },
  { key: 'users', header: 'Người dùng', sortable: true, className: 'text-right tabular-nums', render: (o) => o.userCount },
  { key: 'createdAt', header: 'Ngày tạo', sortable: true, className: 'tabular-nums', render: dateText },
  { key: 'status', header: 'Trạng thái', sortable: true, render: statusTag },
];

function Organizations() {
  const router = useRouter();
  const asked = useSearchParams().get('tab');
  const [tab, setTab] = useState<OrgTab>(ORG_TABS.find((t) => t.value === asked)?.value ?? 'all');
  const [now] = useState(() => Date.now());
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const keyword = search.trim().toLowerCase();
  const rows = useMemo(() => {
    const list = (orgs.data ?? []).filter((o) => matchTab(o, tab)).filter((o) => !keyword || `${o.name} ${o.code}`.toLowerCase().includes(keyword));
    if (!sort) return list;
    const val = SORT_VALUE[sort.key];
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi'));
    });
  }, [orgs.data, keyword, sort, tab]);
  // Bấm cột mới: tăng dần; bấm lại cột đang sắp: đổi chiều
  const onSort = (key: string) =>
    setSort((s) => (s?.key === key ? { key: s.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: key as SortKey, dir: 'asc' }));

  let body;
  if (orgs.isLoading) body = <ListState kind="loading" />;
  else if (orgs.isError) body = <ListState kind="error" onRetry={() => orgs.refetch()} />;
  else if (rows.length === 0)
    body = <ListState kind="empty" emptyText={keyword || tab !== 'all' ? 'Không có doanh nghiệp khớp bộ lọc.' : 'Chưa có doanh nghiệp nào.'} />;
  else
    body = (
      <DataTable
        caption="Danh sách doanh nghiệp"
        rows={rows}
        rowKey={(o) => o.id}
        columns={COLUMNS}
        sort={sort}
        onSort={onSort}
        onOpen={(o) => router.push(`/platform/organizations/${o.id}`)}
        card={(o) => (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{o.name}</p>
              <p className="truncate text-xs text-slate-500">
                {o.code} · {o.userCount} người dùng · {dateText(o)}
              </p>
              {o.planName && <div className="mt-1">{planTag(o)}</div>}
            </div>
            {statusTag(o)}
          </div>
        )}
      />
    );

  return (
    <div className="flex flex-col gap-3 p-4 md:gap-4 md:p-6">
      <PageHeading
        className="mb-0"
        eyebrow="Khách hàng nền tảng"
        title="Doanh nghiệp"
        description="Chọn một doanh nghiệp để xem tổng quan, người dùng, vai trò, nhật ký và bật/tắt Trợ lý AI. Mỗi lần xem và thay đổi đều được ghi lại."
      />
      <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <SearchBox value={search} onChange={setSearch} label="Tìm doanh nghiệp" placeholder="Tên hoặc mã doanh nghiệp" />
          <Tabs tabs={[...ORG_TABS]} value={tab} onChange={setTab} label="Lọc doanh nghiệp" className="!px-0" />
          {body}
        </div>
        {orgs.data && <OrgRail stats={orgStats(orgs.data, now)} now={now} />}
      </div>
    </div>
  );
}

export default function PlatformOrganizationsPage() {
  return (
    <Suspense>
      <Organizations />
    </Suspense>
  );
}
