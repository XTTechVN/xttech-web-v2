'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { getGlassOrders, getProjects } from '@/actions';
import { getProductionOrders } from '@/actions/project';
import { Button, FilterDrawer, SearchField, type FilterGroup } from '@/components-remake';
import { GLASS_ORDER_STATUS_MAP } from '@/config/warehouse';
import { useCan, useDebounce } from '@/hooks';
import type { GlassOrderStatus, WarehouseSupplier } from '@/types';
import { GlassOrdersTable } from './glass-orders-table';

const PAGE = 20;
export const GLASS_ORDERS_QUERY_KEY = 'glass-orders';
const STATUSES: GlassOrderStatus[] = ['draft', 'ordered', 'delivered', 'assembled'];
const STATUS_OPTIONS = STATUSES.map((s) => ({ value: s, label: GLASS_ORDER_STATUS_MAP[s]?.label ?? s }));

interface GlassOrdersListProps {
  /** Cố định dự án (trang dự án): ẩn nhóm lọc Dự án và cột Dự án */
  projectId?: number;
  /** Có danh sách nhà cung cấp kính thì hiện nhóm lọc Nhà cung cấp */
  glassSuppliers?: WarehouseSupplier[];
  /** Nút đặt cạnh "Làm mới" (ví dụ Lập đơn đặt kính) */
  actions?: ReactNode;
}

// Danh sách đơn đặt kính có tìm kiếm + bộ lọc chung, phân trang 20 đơn/lần. Mặc định không lọc nên hiện toàn bộ.
export function GlassOrdersList({ projectId: fixedProjectId, glassSuppliers, actions }: GlassOrdersListProps) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const projectId = fixedProjectId ?? (filters.project ? Number(filters.project) : undefined);
  const productionOrderId = filters.productionOrder ? Number(filters.productionOrder) : undefined;
  const supplierId = filters.supplier ? Number(filters.supplier) : undefined;
  const status = (filters.status || undefined) as GlassOrderStatus | undefined;

  const projects = useQuery({
    queryKey: ['warehouse', 'glass-projects'],
    queryFn: () => getProjects({ limit: 100 }),
    enabled: !fixedProjectId && can('project:read'),
    staleTime: 5 * 60 * 1000,
  });
  const productionOrders = useQuery({
    queryKey: ['project_production_orders', projectId],
    queryFn: () => getProductionOrders(projectId!),
    enabled: !!projectId && can('production_order:read'),
    staleTime: 60 * 1000,
  });

  const list = useInfiniteQuery({
    queryKey: [GLASS_ORDERS_QUERY_KEY, { search: keyword, projectId, productionOrderId, supplierId, status }],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getGlassOrders({ search: keyword || undefined, projectId, productionOrderId, supplierId, status, offset: pageParam, limit: PAGE }),
    getNextPageParam: (last) => (last?.meta?.next ? (last.meta.offset ?? 0) + (last.meta.limit ?? PAGE) : undefined),
    staleTime: 0,
  });
  const rows = useMemo(() => list.data?.pages.flatMap((p) => p?.items ?? []) ?? [], [list.data]);
  const total = list.data?.pages[0]?.meta?.total ?? rows.length;

  const groups: FilterGroup[] = [];
  if (!fixedProjectId) {
    groups.push({
      key: 'project',
      label: 'Dự án',
      options: (projects.data?.items ?? []).map((p) => ({ value: String(p.id), label: p.name, hint: p.code })),
    });
  }
  groups.push({
    key: 'productionOrder',
    label: projectId ? 'Lệnh sản xuất' : 'Lệnh sản xuất (chọn dự án trước)',
    options: (productionOrders.data?.items ?? []).map((o) => ({ value: String(o.id), label: `${o.code} - ${o.name}` })),
  });
  groups.push({ key: 'status', label: 'Trạng thái', options: STATUS_OPTIONS, side: false });
  if (glassSuppliers) {
    groups.push({ key: 'supplier', label: 'Nhà cung cấp', options: glassSuppliers.map((s) => ({ value: String(s.id), label: s.name })) });
  }

  // Đổi dự án thì lệnh SX cũ không còn hợp lệ
  const handleFilters = (next: Record<string, string>) => {
    setFilters(next.project !== filters.project ? { ...next, productionOrder: '' } : next);
  };
  const filtered = !!keyword || Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <SearchField value={search} onChange={setSearch} label="Tìm đơn đặt kính" placeholder="Tìm theo mã đơn, ghi chú..." />
        <div className="ml-auto flex flex-none items-center gap-2">
          <FilterDrawer groups={groups} value={filters} onChange={handleFilters} />
          <Button
            variant="outline"
            icon={<RefreshCw size={16} className={list.isFetching ? 'animate-spin' : ''} />}
            iconOnly="mobile"
            onClick={() => queryClient.invalidateQueries({ queryKey: [GLASS_ORDERS_QUERY_KEY] })}
          >
            Làm mới
          </Button>
          {actions}
        </div>
      </div>

      {list.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-block border border-slate-200/80 bg-white py-12 text-center">
          <p className="text-sm text-slate-600">Không tải được danh sách đơn đặt kính.</p>
          <Button variant="outline" onClick={() => list.refetch()}>Thử lại</Button>
        </div>
      ) : (
        <>
          <GlassOrdersTable
            projectId={fixedProjectId}
            showProject={!fixedProjectId}
            orders={rows}
            loading={list.isLoading}
            filtered={filtered}
            onRefresh={() => queryClient.invalidateQueries({ queryKey: [GLASS_ORDERS_QUERY_KEY] })}
          />
          {list.hasNextPage && (
            <div className="flex justify-center">
              <Button variant="outline" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
                {`Xem thêm (${total - rows.length})`}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
