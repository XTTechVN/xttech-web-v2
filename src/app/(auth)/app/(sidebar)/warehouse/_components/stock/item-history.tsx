'use client';

import { useState } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { getWarehouseItemHistory } from '@/actions';
import { Button, DateTimeField, DrawerSection, FilterDrawer, InfoRow, TabState, type FilterGroup } from '@/components-remake';
import { RECEIPT_TYPE_MAP } from '@/config';
import type { ReceiptType, WarehouseItemHistoryRow } from '@/types';
import { cn } from '@/utils/cn';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { ReceiptDrawer } from '../receipts/receipt-drawer';
import { fmtDate, num } from '../format';
import { ItemHistoryRow } from './item-history-row';

const PAGE_SIZE = 20;

const GROUPS: FilterGroup[] = [
  { key: 'type', label: 'Loại phiếu', side: false, options: Object.entries(RECEIPT_TYPE_MAP).map(([value, label]) => ({ value, label })) },
];

const NO_RANGE = { from: '', to: '' };

// Danh sách đã sắp mới nhất trước nên chỉ cần gom các dòng liền nhau cùng tháng
const groupByMonth = (rows: WarehouseItemHistoryRow[]) =>
  rows.reduce<{ month: string; rows: WarehouseItemHistoryRow[] }[]>((groups, row) => {
    const d = new Date(row.occurredAt);
    const month = `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
    const last = groups[groups.length - 1];
    if (last?.month === month) last.rows.push(row);
    else groups.push({ month, rows: [row] });
    return groups;
  }, []);

const LIST = 'divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80';

// Lịch sử nhập / xuất của một vật tư; cha đặt key theo vật tư để bộ lọc bắt đầu lại
export function ItemHistory({ itemId, unit }: { itemId: number; unit: string }) {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [range, setRange] = useState(NO_RANGE);
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const params = {
    receiptType: (filters.type || undefined) as ReceiptType | undefined,
    dateFrom: range.from || undefined,
    dateTo: range.to || undefined,
  };

  const history = useInfiniteQuery({
    queryKey: ['warehouse', 'item-history', itemId, params],
    queryFn: ({ pageParam }) => getWarehouseItemHistory(itemId, { ...params, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
    placeholderData: keepPreviousData,
  });

  const first = history.data?.pages[0];
  const summary = first?.summary;
  const pending = first?.pending ?? [];
  const rows = history.data?.pages.flatMap((p) => p.items) ?? [];
  const dated = !!(params.dateFrom || params.dateTo);
  const filtered = !!params.receiptType || dated;
  const unitLabel = toDisplayUnit(unit);
  const qty = (n: number) => `${num(n)} ${unitLabel}`;
  const list = (items: WarehouseItemHistoryRow[]) => (
    <ul className={LIST}>
      {items.map((row) => (
        <ItemHistoryRow key={row.receiptId} row={row} unit={unitLabel} onOpen={setReceiptId} />
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <FilterDrawer
          groups={GROUPS}
          value={filters}
          onChange={setFilters}
          extra={{
            count: range.from || range.to ? 1 : 0,
            onReset: () => setRange(NO_RANGE),
            node: (
              <>
                <DateTimeField label="Từ ngày" value={range.from} max={range.to || undefined} onChange={(from) => setRange((r) => ({ ...r, from }))} />
                <DateTimeField label="Đến ngày" value={range.to} min={range.from || undefined} onChange={(to) => setRange((r) => ({ ...r, to }))} />
              </>
            ),
          }}
        />
      </div>

      <TabState
        loading={history.isPending}
        error={history.isError && !first}
        onRetry={() => history.refetch()}
        empty={false}
        emptyText=""
      >
        <div className={cn('transition-opacity', history.isPlaceholderData && 'opacity-60')} aria-busy={history.isPlaceholderData}>
          {summary && (
            <DrawerSection title="Tổng hợp" hint={dated ? '(tổng nhập, xuất theo khoảng ngày)' : undefined}>
              <InfoRow label="Tồn đầu (khai báo ban đầu / ngoài phiếu)">
                {qty(summary.openingStock)}
                <span className="block text-xs text-slate-500">Từ {fmtDate(summary.openingAt)}</span>
              </InfoRow>
              <InfoRow label="Tổng nhập">
                <span className="font-semibold text-emerald-600">+{qty(summary.totalIn)}</span>
              </InfoRow>
              <InfoRow label="Tổng xuất">
                <span className="font-semibold text-red-600">−{qty(summary.totalOut)}</span>
              </InfoRow>
              <InfoRow label="Tồn hiện tại">
                <strong className="font-semibold">{qty(summary.currentStock)}</strong>
              </InfoRow>
            </DrawerSection>
          )}

          {pending.length > 0 && <DrawerSection title={`Chờ duyệt (${pending.length})`}>{list(pending)}</DrawerSection>}

          <DrawerSection title="Phiếu đã duyệt">
            <TabState
              loading={false}
              empty={rows.length === 0}
              emptyText={filtered ? 'Không có phiếu khớp bộ lọc.' : 'Mặt hàng chưa có phiếu nhập / xuất đã duyệt.'}
            >
              {groupByMonth(rows).map((group) => (
                <div key={group.month} className="flex flex-col gap-2">
                  <h4 className="text-xs font-semibold text-slate-700">{group.month}</h4>
                  {list(group.rows)}
                </div>
              ))}
              {history.hasNextPage && (
                <Button variant="outline" loading={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>
                  {history.isFetchNextPageError ? 'Tải lỗi, thử lại' : 'Xem thêm'}
                </Button>
              )}
            </TabState>
          </DrawerSection>
        </div>
      </TabState>

      <ReceiptDrawer receiptId={receiptId} readOnly onClose={() => setReceiptId(null)} onOpenReceipt={setReceiptId} />
    </div>
  );
}
