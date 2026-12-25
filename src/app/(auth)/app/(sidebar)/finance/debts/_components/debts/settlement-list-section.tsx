'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { GitCompareArrows } from 'lucide-react';
import { getWarehouseSuppliers } from '@/actions/warehouse';
import { TablePagination } from '@/components/table';
import { Button, DataTable, FilterDrawer, SearchField, Tabs, TabState, Tag, type Column, type FilterGroup } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { SETTLEMENT_ROUND_STATUS_MAP, SETTLEMENT_STATUS_MAP, SETTLEMENT_STATUS_OPTIONS } from '@/config/finance-settlement';
import { usePageTransition } from '@/contexts';
import { useCan, useDebounce } from '@/hooks';
import type { SettlementStatus } from '@/types';
import { formatCurrency } from '@/utils';
import { SETTLEMENT_LIST_TABS, type SettlementListKey } from './debts.constants';
import { loadSettlementRows, type SettlementListRow } from './settlement-list-rows';

const EMPTY_TEXT: Record<SettlementListKey, string> = {
  open: 'Không còn hóa đơn mua nào cần đối chiếu.',
  draft: 'Không có đối chiếu nào đang chờ ghi sổ.',
  posted: 'Chưa có đối chiếu nào đã ghi sổ.',
};

function StatusTags({ row }: { row: SettlementListRow }) {
  const meta = row.round
    ? SETTLEMENT_ROUND_STATUS_MAP[row.round.status]
    : row.invoiceStatus
      ? SETTLEMENT_STATUS_MAP[row.invoiceStatus]
      : null;
  return (
    <div className="flex flex-col items-start gap-1">
      {meta && <Tag tone={meta.tone}>{meta.label}</Tag>}
      {row.detail && <span className="text-xs font-medium text-blue-700">{row.detail}</span>}
      {row.round?.overTolerance && <span className="text-xs font-medium text-amber-700">Lệch vượt dung sai</span>}
    </div>
  );
}

/** Khối hướng dẫn thu gọn, dành cho người không rành kế toán */
function Guide() {
  return (
    <details className="rounded-block border border-slate-200/80 bg-white text-sm text-slate-700">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold text-slate-900">Trang này dùng để làm gì?</summary>
      <div className="space-y-2 border-t border-slate-100 p-4">
        <p>Ghi giá trên hóa đơn mua vào sổ, cho khớp với hàng đã nhập kho.</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Hàng về thì lập phiếu nhập kho. Có hóa đơn thì nhập ở Tài chính &gt; Thuế.</li>
          <li>Bấm &quot;Đối chiếu&quot;, chọn phiếu nhập cho từng dòng hàng trên hóa đơn.</li>
          <li>Xem trước số tiền rồi bấm &quot;Ghi sổ&quot;.</li>
        </ol>
        <p>Xong thì được: giá hàng trong kho, tiền nợ nhà cung cấp và thuế đúng theo hóa đơn.</p>
        <p>Nhà cung cấp gửi hóa đơn sửa giá hoặc thuế: bấm &quot;Đối chiếu&quot; ở dòng &quot;Hóa đơn điều chỉnh&quot; rồi ghi số chênh.</p>
      </div>
    </details>
  );
}

function SettlementList({ tab, refreshSignal }: { tab: SettlementListKey; refreshSignal: number }) {
  const { can } = useCan();
  const { navigateTo } = usePageTransition();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const term = useDebounce(search, 300).trim();

  const suppliers = useQuery({
    queryKey: ['finance', 'lookups', 'suppliers'],
    queryFn: () => getWarehouseSuppliers({ limit: 200 }),
    enabled: tab !== 'open' && can('warehouse_supplier:read'),
    staleTime: 60_000,
  });
  const groups: FilterGroup[] =
    tab === 'open'
      ? [{ key: 'invoiceStatus', label: 'Tình trạng', side: false, options: SETTLEMENT_STATUS_OPTIONS.filter((o) => o.value !== 'settled') }]
      : [{ key: 'supplierId', label: 'Nhà cung cấp', options: (suppliers.data?.items ?? []).map((s) => ({ value: String(s.id), label: s.name })) }];

  const params = {
    tab,
    search: term || undefined,
    invoiceStatus: (filters.invoiceStatus || undefined) as SettlementStatus | undefined,
    supplierId: filters.supplierId ? Number(filters.supplierId) : undefined,
    offset: (page - 1) * pageSize,
    limit: pageSize,
  };
  const query = useQuery({
    queryKey: ['purchase-settlements', params, refreshSignal],
    queryFn: () => loadSettlementRows(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const rows = query.data?.rows ?? [];
  const totalPages = Math.ceil((query.data?.total ?? 0) / pageSize);
  // Trang cuối hết dữ liệu thì lùi về trang còn dữ liệu
  if (query.data && !query.isPlaceholderData && page > 1 && page > totalPages) setPage(Math.max(totalPages, 1));

  const open = (row: SettlementListRow) => navigateTo(`/app/finance/debts/settlements/${row.invoiceId}`);
  const action = (row: SettlementListRow) => (
    <Button variant="outline" icon={<GitCompareArrows size={16} />} onClick={() => open(row)}>
      Đối chiếu
    </Button>
  );

  const columns: Column<SettlementListRow>[] = [
    {
      key: 'invoice',
      header: 'Hóa đơn',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-mono font-bold text-slate-900">{r.invoiceLabel}</span>
          <span className="font-mono text-xs text-slate-500">{r.invoiceDate}</span>
        </div>
      ),
    },
    { key: 'supplier', header: 'Nhà cung cấp', render: (r) => <span className="[overflow-wrap:anywhere]">{r.supplierName}</span> },
    { key: 'total', header: 'Tổng tiền', className: MONEY_COL, render: (r) => formatCurrency(r.total) },
    { key: 'status', header: 'Trạng thái', render: (r) => <StatusTags row={r} /> },
    { key: 'action', header: 'Thao tác', className: 'text-right', render: action },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchField
          label="Tìm hóa đơn cần đối chiếu"
          placeholder="Tìm số hóa đơn, nhà cung cấp..."
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
        />
        <FilterDrawer
          groups={groups}
          value={filters}
          onChange={(v) => {
            setFilters(v);
            setPage(1);
          }}
        />
      </div>

      <TabState
        loading={query.isLoading}
        error={query.isError && !query.data}
        onRetry={() => query.refetch()}
        empty={rows.length === 0}
        emptyText={term || Object.values(filters).some(Boolean) ? 'Không có mục khớp bộ lọc.' : EMPTY_TEXT[tab]}
      >
        <DataTable
          caption="Danh sách đối chiếu hóa đơn mua"
          rows={rows}
          rowKey={(r) => r.key}
          columns={columns}
          card={(r) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-sm font-bold text-slate-900">{r.invoiceLabel}</span>
                <span className="font-mono text-sm font-bold tabular-nums text-primary">{formatCurrency(r.total)}</span>
              </div>
              <span className="text-sm text-slate-800 [overflow-wrap:anywhere]">{r.supplierName}</span>
              <span className="font-mono text-xs text-slate-500">{r.invoiceDate}</span>
              <StatusTags row={r} />
            </div>
          )}
          cardActions={action}
        />
      </TabState>

      {totalPages > 1 && (
        <TablePagination
          currentPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

export function SettlementListSection({ refreshSignal = 0 }: { refreshSignal?: number }) {
  const [tab, setTab] = useState<SettlementListKey>('open');
  return (
    <div className="space-y-3">
      <Guide />
      <Tabs label="Danh sách đối chiếu" tabs={SETTLEMENT_LIST_TABS} value={tab} onChange={setTab} autoScroll={false} className="px-0" />
      <SettlementList key={tab} tab={tab} refreshSignal={refreshSignal} />
    </div>
  );
}
