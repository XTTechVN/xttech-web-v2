'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { getAccessories } from '@/actions';
import { Button, DrawerBody, DrawerHeader, SearchField, SideDrawer, TabState } from '@/components-remake';
import { isSameUnit } from '@/components/warehouse/utils/catalog-info';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { WAREHOUSE_CATALOG_STATE_MAP } from '@/config';
import { useCan, useDebounce } from '@/hooks';
import type { Accessory, WarehouseItem } from '@/types';

const LABEL = 'Phụ kiện trong danh mục';
const RESULT_LIMIT = 30;

interface Props {
  /** Mặt hàng đang sửa; không có = đang thêm mới */
  item?: WarehouseItem;
  /** Đơn vị kho đang chọn trên form */
  unit: string;
  /** undefined: chưa đổi; null: gỡ liên kết */
  value: Accessory | null | undefined;
  onChange: (value: Accessory | null | undefined) => void;
}

// Danh sách kết quả tìm ở máy chủ, không tải hết danh mục
function AccessorySearch({ onPick }: { onPick: (accessory: Accessory) => void }) {
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  const query = useQuery({
    queryKey: ['warehouse', 'accessory-link', keyword],
    queryFn: () => getAccessories({ search: keyword || undefined, limit: RESULT_LIMIT, offset: 0, allowDeleted: false }),
    placeholderData: keepPreviousData,
  });
  const rows = query.data?.items ?? [];

  return (
    <div className="flex flex-col gap-2 py-3">
      <SearchField value={search} onChange={setSearch} label="Tìm phụ kiện" placeholder="Tìm theo mã hoặc tên" />
      <TabState
        loading={query.isLoading}
        error={query.isLoadingError}
        onRetry={() => query.refetch()}
        empty={rows.length === 0}
        emptyText="Không tìm thấy phụ kiện phù hợp."
      >
        <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
          {rows.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => onPick(a)}
                className="block min-h-14 w-full cursor-pointer px-3 py-2 text-left active:bg-slate-50 md:hover:bg-slate-50"
              >
                <span className="block text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{a.name}</span>
                <span className="block text-xs text-slate-500 [overflow-wrap:anywhere]">
                  {[a.code, a.category?.name, a.brand?.name, a.unit && toDisplayUnit(a.unit)].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {query.data?.meta.next && <p className="text-xs text-slate-500">Còn kết quả khác, gõ thêm để thu hẹp.</p>}
      </TabState>
    </div>
  );
}

// Chọn hoặc gỡ phụ kiện gắn với mặt hàng kho; cần quyền xem danh mục
export function AccessoryLinkField({ item, unit, value, onChange }: Props) {
  const { can } = useCan();
  const [open, setOpen] = useState(false);
  if (!can('catalog:read')) return null;

  // Hiện liên kết đang có bằng tên, mã do máy chủ trả, không tra theo id
  const current = value === undefined && item?.accessoryId != null ? item : null;
  const emptyText = value === null || item ? WAREHOUSE_CATALOG_STATE_MAP.unlinked : 'Tự gắn theo mã vật tư';
  const text = value
    ? [value.name, value.code].filter(Boolean).join(' · ')
    : current
      ? [current.catalogName, current.catalogCode].filter(Boolean).join(' · ')
      : emptyText;
  const unitMismatch = !!value?.unit && !isSameUnit(value.unit, unit);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-slate-500">{LABEL}</span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control bg-slate-100 px-3 py-2 text-left text-sm md:min-h-10 md:hover:bg-slate-200/70"
      >
        <span className="min-w-0 flex-1 text-slate-900 [overflow-wrap:anywhere]">{text}</span>
        <ChevronRight size={16} className="flex-none text-slate-400" />
      </button>

      {current?.catalogState === 'removed' && <p className="text-xs text-amber-700">{WAREHOUSE_CATALOG_STATE_MAP.removed}</p>}
      {unitMismatch && value?.unit && (
        <p className="text-xs text-amber-700">
          Đơn vị trong danh mục là {toDisplayUnit(value.unit)}, khác đơn vị kho {toDisplayUnit(unit)}. Đơn vị kho giữ nguyên.
        </p>
      )}

      {(value !== undefined || current) && (
        <div>
          <Button variant="outline" onClick={() => onChange(value !== undefined ? undefined : null)}>
            {value === undefined ? 'Gỡ liên kết' : item ? 'Hoàn tác' : 'Bỏ chọn'}
          </Button>
        </div>
      )}

      <SideDrawer isOpen={open} onClose={() => setOpen(false)} label={LABEL}>
        <DrawerHeader compact title={LABEL} onClose={() => setOpen(false)} />
        <DrawerBody>
          <AccessorySearch
            onPick={(accessory) => {
              onChange(accessory);
              setOpen(false);
            }}
          />
        </DrawerBody>
      </SideDrawer>
    </div>
  );
}
