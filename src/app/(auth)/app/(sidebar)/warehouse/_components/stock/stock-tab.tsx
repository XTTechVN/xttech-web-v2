'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { AlertTriangle, ClipboardCheck, ClipboardList, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteWarehouseItem } from '@/actions';
import { Button, ConfirmDelete, FilterDrawer, SearchField, type FilterGroup } from '@/components-remake';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config';
import { useCan } from '@/hooks';
import type { WarehouseItem, WarehouseReceiptItemCreatePayload } from '@/types';
import { includesSearchText, showErrorToast } from '@/utils';
import { buildCatalogFilterGroups, matchesCatalogFilters } from '@/components/warehouse/utils/catalog-info';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { refreshWarehouse } from '../format';
import { TabState } from '@/components-remake';
import { ItemDrawer } from './item-drawer';
import ItemFormDrawer from './item-form-drawer';
import ShortageDrawer from './shortage-drawer';
import { StockList, isLow } from './stock-list';

const GROUPS: FilterGroup[] = [
  { key: 'type', label: 'Phân loại', options: Object.entries(WAREHOUSE_ITEM_TYPE_MAP).map(([value, label]) => ({ value, label })) },
  { key: 'stock', label: 'Tồn kho', options: [{ value: 'low', label: 'Sắp hết hàng' }] },
];

const PAGE_SIZE = 50;

interface Props {
  items: WarehouseItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  /** Mở phiếu nhập có sẵn các dòng mua bù từ kiểm tra thiếu hụt */
  onCreateReceipt: (items: WarehouseReceiptItemCreatePayload[]) => void;
}

export function StockTab({ items, loading, error, onRetry, onCreateReceipt }: Props) {
  const { can } = useCan();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState(false);
  const [deleting, setDeleting] = useState<WarehouseItem | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const kw = search.trim();
  const rows = useMemo(
    () =>
      items.filter(
        (i) =>
          (!filters.type || i.itemType === filters.type) &&
          (!filters.stock || isLow(i)) &&
          matchesCatalogFilters(i, filters) &&
          (!kw || includesSearchText(i.itemName, kw) || includesSearchText(i.itemCode, kw) || includesSearchText(i.location ?? '', kw)),
      ),
    [items, filters, kw],
  );
  const filterGroups = useMemo(() => [...GROUPS, ...buildCatalogFilterGroups(items)], [items]);
  const selected = useMemo(() => items.find((i) => i.id === selectedId) ?? null, [items, selectedId]);
  const filtered = !!kw || Object.values(filters).some(Boolean);

  const { mutate: remove, isPending } = useMutation({
    mutationFn: (id: number) => deleteWarehouseItem(id),
    onSuccess: () => {
      refreshWarehouse();
      toast.success('Đã xóa mặt hàng khỏi kho');
      setDeleting(null);
      setSelectedId(null);
    },
    onError: (e) => showErrorToast(e, 'Không thể xóa mặt hàng'),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <SearchField value={search} onChange={(v) => { setSearch(v); setVisible(PAGE_SIZE); }} label="Tìm mặt hàng" placeholder="Tìm theo mã, tên, vị trí..." />
        <div className="ml-auto flex flex-none items-center gap-2">
          <FilterDrawer groups={filterGroups} value={filters} onChange={(v) => { setFilters(v); setVisible(PAGE_SIZE); }} />
          {can('stock_export:read') && (
            <Button variant="outline" icon={<AlertTriangle size={18} />} iconOnly="mobile" onClick={() => setChecking(true)}>
              Kiểm tra thiếu hụt
            </Button>
          )}
          {can('warehouse_receipt:read') && (
            <Button variant="outline" icon={<ClipboardList size={18} />} iconOnly="mobile" onClick={() => router.push('/app/warehouse/stock-report')}>
              Kiểm tra tồn kho
            </Button>
          )}
          {can('warehouse_receipt:create') && can('warehouse_item:read') && (
            <Button variant="outline" icon={<ClipboardCheck size={18} />} iconOnly="mobile" onClick={() => router.push('/app/warehouse/stock-count')}>
              Cân kho hàng loạt
            </Button>
          )}
          {can('warehouse_item:create') && (
            <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setAdding(true)}>
              Thêm mặt hàng
            </Button>
          )}
        </div>
      </div>

      <TabState
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={rows.length === 0}
        emptyText={filtered ? 'Không có mặt hàng khớp bộ lọc.' : 'Kho chưa có mặt hàng.'}
        emptyAction={
          !filtered &&
          can('warehouse_item:create') && (
            <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>
              Thêm mặt hàng
            </Button>
          )
        }
      >
        <StockList rows={rows.slice(0, visible)} onOpen={(i) => setSelectedId(i.id)} />
        {rows.length > visible && (
          <div className="flex justify-center pt-1">
            <Button variant="outline" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
              {`Xem thêm (${rows.length - visible})`}
            </Button>
          </div>
        )}
      </TabState>

      <ItemDrawer
        item={selected}
        canEdit={can('warehouse_item:update')}
        canDelete={can('warehouse_item:delete')}
        onClose={() => setSelectedId(null)}
        onDelete={setDeleting}
      />
      <ItemFormDrawer isOpen={adding} onClose={() => setAdding(false)} />
      <ShortageDrawer
        isOpen={checking}
        onClose={() => setChecking(false)}
        canCreateReceipt={can('warehouse_receipt:create')}
        onCreateReceipt={onCreateReceipt}
      />
      <ConfirmDelete
        isOpen={!!deleting}
        title="Xác nhận xóa mặt hàng"
        warning=""
        pending={isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting.id)}
      >
        {deleting && (
          <>
            Xóa mặt hàng <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{deleting.itemName}</strong> khỏi kho?
            <span className="mt-3 flex flex-col gap-1.5 rounded-control border border-slate-200 bg-slate-50 p-3 text-xs">
              <span className="flex justify-between gap-2">
                <span className="text-slate-500">Mã vật tư</span>
                <span className="font-mono font-semibold text-slate-900">{deleting.itemCode}</span>
              </span>
              <span className="flex justify-between gap-2">
                <span className="text-slate-500">Tồn kho thực tế</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {deleting.currentStock.toLocaleString('vi-VN')} {toDisplayUnit(deleting.unit)}
                </span>
              </span>
              {deleting.reservedQty > 0 && (
                <span className="flex justify-between gap-2 text-amber-700">
                  <span>Đang giữ chỗ sản xuất</span>
                  <span className="font-semibold tabular-nums">
                    {deleting.reservedQty.toLocaleString('vi-VN')} {toDisplayUnit(deleting.unit)}
                  </span>
                </span>
              )}
            </span>
            <span className="mt-2 block text-xs italic text-slate-500">Hệ thống chặn xóa nếu mặt hàng còn tồn kho thực tế hoặc đang được giữ chỗ trong các dự án.</span>
          </>
        )}
      </ConfirmDelete>
    </div>
  );
}
