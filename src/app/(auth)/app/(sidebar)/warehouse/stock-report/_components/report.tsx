'use client';

import { useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { exportWarehouseStockReport, getWarehouseStockReport } from '@/actions';
import { Button, DateTimeField, Select, TabState } from '@/components-remake';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config';
import type { WarehouseItemType, WarehouseStockReportParams } from '@/types';
import { showErrorToast } from '@/utils';
import { StockReportList } from './list';

const PAGE_SIZE = 50;
const TYPE_OPTIONS = Object.entries(WAREHOUSE_ITEM_TYPE_MAP).map(([value, label]) => ({ value, label }));

// Từ ngày đầu tháng đến hôm nay, theo giờ máy
const currentMonthRange = () => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return { from: `${month}-01`, to: `${month}-${String(now.getDate()).padStart(2, '0')}` };
};

export function StockReport() {
  const [range, setRange] = useState(currentMonthRange);
  const [itemType, setItemType] = useState('');
  const valid = !!range.from && !!range.to && range.from <= range.to;
  const params: WarehouseStockReportParams = {
    dateFrom: range.from,
    dateTo: range.to,
    itemType: (itemType || undefined) as WarehouseItemType | undefined,
  };

  const list = useInfiniteQuery({
    queryKey: ['warehouse', 'stock-report', params],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getWarehouseStockReport({ ...params, limit: PAGE_SIZE, offset: pageParam }),
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
    enabled: valid,
    // Số liệu tính lại từ phiếu mỗi lần xem, giống file Excel
    staleTime: 0,
  });
  const rows = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);
  const summary = list.data?.pages[0]?.summary;
  const total = list.data?.pages[0]?.meta.total ?? rows.length;

  const download = useMutation({
    mutationFn: exportWarehouseStockReport,
    onError: (e) => showErrorToast(e, 'Không thể xuất báo cáo kho'),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 items-start gap-2 rounded-block border border-slate-200/80 bg-white p-3 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] md:gap-3 md:p-4">
        <DateTimeField label="Từ ngày" value={range.from} max={range.to || undefined} onChange={(from) => setRange((r) => ({ ...r, from }))} />
        <DateTimeField label="Đến ngày" value={range.to} min={range.from || undefined} onChange={(to) => setRange((r) => ({ ...r, to }))} />
        <div className="col-span-2 md:col-span-1">
          <Select label="Phân loại" value={itemType} options={TYPE_OPTIONS} onChange={setItemType} placeholder="Tất cả" clearLabel="Tất cả" />
        </div>
        {/* mt: ngang hàng với ô nhập, bỏ qua chiều cao nhãn */}
        <Button
          icon={<Download size={18} />}
          className="col-span-2 md:col-span-1 md:mt-[22px]"
          disabled={!valid}
          loading={download.isPending}
          onClick={() => download.mutate(params)}
        >
          Xuất Excel
        </Button>
      </div>

      <TabState
        loading={list.isLoading}
        error={list.isLoadingError}
        onRetry={() => list.refetch()}
        empty={rows.length === 0}
        emptyText={valid ? 'Không có vật tư trong kỳ đã chọn.' : 'Chọn Từ ngày và Đến ngày hợp lệ để xem báo cáo.'}
      >
        {summary && (
          // key: đổi bộ lọc thì đóng hết dòng đang mở
          <StockReportList
            key={`${params.dateFrom}|${params.dateTo}|${params.itemType ?? ''}`}
            rows={rows}
            summary={summary}
            total={total}
            dateFrom={params.dateFrom}
            dateTo={params.dateTo}
          />
        )}
        {list.hasNextPage && (
          <div className="flex flex-col items-center gap-1 pt-1">
            <Button variant="outline" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              {`Xem thêm (${total - rows.length})`}
            </Button>
            {list.isFetchNextPageError && (
              <p role="alert" className="text-xs text-red-600">
                Không tải thêm được dữ liệu, hãy thử lại.
              </p>
            )}
          </div>
        )}
      </TabState>
    </div>
  );
}
