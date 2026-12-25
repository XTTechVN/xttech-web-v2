'use client';

import { useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getInventoryReconciliation } from '@/actions';
import { Checkbox } from '@/components';
import { FilterDrawer, MonthStepper, SearchField, TabState } from '@/components-remake';
import { TablePagination } from '@/components/table';
import { RECONCILIATION_CAUSE_OPTIONS } from '@/config/finance-reconciliation';
import { useDebounce } from '@/hooks';
import type { ReconciliationCause, ReconciliationRow } from '@/types';
import { cn } from '@/utils';
import { ReconciliationDocumentsDrawer } from './reconciliation-documents-drawer';
import { ReconciliationSummary } from './reconciliation-summary';
import { ReconciliationTable } from './reconciliation-table';

const MONTH_PARAM = 'month';

interface Props {
  refreshSignal: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function InventoryReconciliationSection({ refreshSignal, onOpenVoucherDetail }: Props) {
  // Tháng nằm trên URL (`?month=YYYY-MM`) để nút "Đi tới" mở đúng tháng, F5 giữ nguyên
  const raw = useSearchParams().get(MONTH_PARAM);
  const monthValue = raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : dayjs().format('YYYY-MM');
  const [year, month] = monthValue.split('-').map(Number);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [onlyDifference, setOnlyDifference] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [opened, setOpened] = useState<ReconciliationRow | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const term = useDebounce(search, 300).trim();

  const changeMonth = (next: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set(MONTH_PARAM, next);
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    setPage(1);
  };
  const changeCause = (cause: string) => {
    setFilters(cause ? { cause } : {});
    setPage(1);
  };

  // Bảng nằm dưới phần tóm tắt: lọc xong thì đưa bảng vào tầm nhìn
  const pickCause = (cause: ReconciliationCause) => {
    changeCause(cause);
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const params = {
    year,
    month,
    search: term || undefined,
    cause: (filters.cause || undefined) as ReconciliationCause | undefined,
    onlyDifference,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  };
  const query = useQuery({
    queryKey: ['finance', 'inventory-reconciliation', params, refreshSignal],
    queryFn: () => getInventoryReconciliation(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const data = query.data;
  const rows = data?.items ?? [];
  const totalPages = Math.ceil((data?.meta.total ?? 0) / pageSize);
  // Trang cuối hết dữ liệu thì lùi về trang còn dữ liệu
  if (data && !query.isPlaceholderData && page > 1 && page > totalPages) setPage(Math.max(totalPages, 1));
  const filtered = Boolean(term || filters.cause);

  return (
    <div className="space-y-3">
      <MonthStepper value={monthValue} onChange={changeMonth} />

      <TabState loading={query.isLoading} error={query.isError && !data} onRetry={() => query.refetch()} empty={false} emptyText="">
        {data && (
          <div className={cn('space-y-3 transition-opacity', query.isPlaceholderData && 'opacity-50')} aria-busy={query.isPlaceholderData}>
            <ReconciliationSummary summary={data.summary} onPickCause={pickCause} />
            <div ref={tableRef} className="flex scroll-mt-20 flex-wrap items-center gap-2">
              <SearchField
                label="Tìm vật tư đối soát"
                placeholder="Tìm mã hoặc tên vật tư..."
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
              />
              <FilterDrawer
                groups={[{ key: 'cause', label: 'Nguyên nhân', options: RECONCILIATION_CAUSE_OPTIONS }]}
                value={filters}
                onChange={(v) => changeCause(v.cause ?? '')}
              />
              <Checkbox
                label="Chỉ dòng lệch"
                checked={onlyDifference}
                onChange={(e) => {
                  setOnlyDifference(e.target.checked);
                  setPage(1);
                }}
              />
            </div>
            {rows.length > 0 ? (
              <ReconciliationTable rows={rows} onOpen={setOpened} />
            ) : (
              <p className="rounded-block border border-slate-200/80 bg-white py-12 text-center text-sm text-slate-600">
                {filtered ? 'Không có vật tư khớp bộ lọc.' : onlyDifference ? 'Không có vật tư nào bị lệch.' : 'Chưa có số liệu kho trong kỳ.'}
              </p>
            )}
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
        )}
      </TabState>

      <ReconciliationDocumentsDrawer
        year={year}
        month={month}
        row={opened}
        onClose={() => setOpened(null)}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
