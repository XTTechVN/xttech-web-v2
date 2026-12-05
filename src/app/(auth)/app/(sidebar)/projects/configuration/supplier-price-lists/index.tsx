'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { CheckCircle2, FileSpreadsheet, FilePenLine, Plus, Upload } from 'lucide-react';
import { getSupplierPriceLists, getWarehouseSuppliers } from '@/actions';
import { AccessDenied } from '@/components/access-denied';
import { Button, FilterDrawer, SearchField, StatGrid, TabState } from '@/components-remake';
import { useCan, useDebounce } from '@/hooks';
import type { SupplierPriceItem, SupplierPriceListDetail, SupplierPriceStatus } from '@/types';
import { ActivateDrawer } from './_components/activate-drawer';
import { DoorPricePresetDrawer } from './_components/door-price/door-price-preset-drawer';
import { PriceListEditorDrawer } from './_components/editor';
import { PriceListImportDrawer } from './_components/import';
import { PriceListDrawer } from './_components/price-list-drawer';
import { PriceListFormDrawer } from './_components/price-list-form-drawer';
import { PriceListList } from './_components/price-list-list';
import {
  PRICE_LIST_KEY,
  PRICE_LIST_PAGE_SIZE,
  PRICE_LIST_STATS_KEY,
  PRICE_LIST_STATUS_FILTER,
} from './_constants/supplier-price-lists.constants';

// Bảng giá đại lý của nhà cung cấp cửa nguyên bộ: danh sách, tạo/sửa đầu bảng giá, soạn nội dung, nhập Excel, kích hoạt
export default function SupplierPriceListsTab() {
  const { can, isReady } = useCan();
  const canRead = can('supplier_price:read');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<{ detail: SupplierPriceListDetail | null; supplierId?: number } | null>(null);
  const [editor, setEditor] = useState<{ detail: SupplierPriceListDetail; open: boolean; pendingItem?: SupplierPriceItem } | null>(null);
  const [activating, setActivating] = useState<SupplierPriceListDetail | null>(null);
  const [importing, setImporting] = useState(false);

  // ?forDoor=<id>: đi từ drawer mẫu cửa NCC để khai báo giá cho mẫu cửa đó
  const router = useRouter();
  const pathname = usePathname();
  const forDoorRaw = Number(useSearchParams().get('forDoor'));
  const forDoor = Number.isInteger(forDoorRaw) && forDoorRaw > 0 ? forDoorRaw : null;
  const canDeclarePrice = can('supplier_price:update') && can('supplier_price:create');
  const closeForDoor = () => router.replace(`${pathname}?tab=supplier-price-lists`, { scroll: false });

  const kw = useDebounce(search.trim(), 300);
  const status = (filter.status || undefined) as SupplierPriceStatus | undefined;
  const supplierId = filter.supplier ? Number(filter.supplier) : undefined;

  const listQuery = useInfiniteQuery({
    queryKey: [PRICE_LIST_KEY, kw, supplierId, status],
    initialPageParam: 0,
    enabled: canRead,
    queryFn: ({ pageParam }) => getSupplierPriceLists({ offset: pageParam, limit: PRICE_LIST_PAGE_SIZE, search: kw || undefined, supplierId, status }),
    getNextPageParam: (last) => (last?.meta?.next ? (last.meta.offset ?? 0) + (last.meta.limit ?? PRICE_LIST_PAGE_SIZE) : undefined),
  });
  const statsQuery = useQuery({
    queryKey: [PRICE_LIST_STATS_KEY],
    queryFn: () => getSupplierPriceLists({ limit: 500 }),
    enabled: canRead,
  });
  const suppliersQuery = useQuery({
    queryKey: ['warehouse-suppliers', 'door_set'],
    queryFn: () => getWarehouseSuppliers({ supplier_type: 'door_set', limit: 200 }),
    enabled: canRead,
  });

  const rows = useMemo(() => listQuery.data?.pages.flatMap((p) => p?.items ?? []) ?? [], [listQuery.data]);
  const total = listQuery.data?.pages[0]?.meta?.total ?? rows.length;
  const all = useMemo(() => statsQuery.data?.items ?? [], [statsQuery.data]);
  const filtered = !!kw || !!supplierId || !!status;

  if (!isReady) return null;
  if (!canRead) return <AccessDenied />;

  const stats = [
    { label: 'Tổng bảng giá', value: statsQuery.data?.meta.total ?? all.length, icon: FileSpreadsheet },
    { label: 'Đang hiệu lực', value: all.filter((d) => d.status === 'active').length, icon: CheckCircle2 },
    { label: 'Bản nháp', value: all.filter((d) => d.status === 'draft').length, icon: FilePenLine },
  ];

  const addButton = can('supplier_price:create') && (
    <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setForm({ detail: null })}>
      Thêm bảng giá
    </Button>
  );

  return (
    <div className="flex flex-col gap-4 px-4 pb-4 md:px-6 md:pb-6">
      <StatGrid items={stats} />
      <div className="flex items-center gap-2">
        <SearchField value={search} onChange={setSearch} label="Tìm bảng giá NCC" placeholder="Tìm theo mã hoặc tên bảng giá..." />
        <FilterDrawer
          groups={[
            { key: 'supplier', label: 'Nhà cung cấp', options: (suppliersQuery.data?.items ?? []).map((s) => ({ value: String(s.id), label: s.name })) },
            { key: 'status', label: 'Trạng thái', options: PRICE_LIST_STATUS_FILTER },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <div className="ml-auto flex items-center gap-2">
          {can('supplier_price:import') && (
            <Button variant="outline" icon={<Upload size={18} />} iconOnly="mobile" onClick={() => setImporting(true)}>
              Nhập từ Excel
            </Button>
          )}
          {addButton}
        </div>
      </div>

      <TabState
        loading={listQuery.isLoading}
        error={listQuery.isError}
        onRetry={() => listQuery.refetch()}
        empty={rows.length === 0}
        emptyText={filtered ? 'Không có bảng giá khớp bộ lọc.' : 'Chưa có bảng giá nhà cung cấp.'}
        emptyAction={!filtered && addButton}
      >
        <PriceListList rows={rows} onOpen={(r) => setSelectedId(r.id)} />
        {listQuery.hasNextPage && (
          <div className="flex justify-center pt-3">
            <Button variant="outline" loading={listQuery.isFetchingNextPage} onClick={() => listQuery.fetchNextPage()}>
              {`Xem thêm (${total - rows.length})`}
            </Button>
          </div>
        )}
      </TabState>

      <PriceListDrawer
        priceListId={selectedId}
        onClose={() => setSelectedId(null)}
        onEditHeader={(d) => setForm({ detail: d })}
        onOpenEditor={(d) => setEditor({ detail: d, open: true })}
        onActivate={setActivating}
        onOpenOther={setSelectedId}
      />
      <PriceListFormDrawer
        isOpen={!!form}
        initialData={form?.detail ?? null}
        onClose={() => setForm(null)}
        onSaved={(d) => {
          setForm(null);
          setSelectedId(d.id);
        }}
      />
      {editor && (
        <PriceListEditorDrawer
          isOpen={editor.open}
          detail={editor.detail}
          pendingItem={editor.pendingItem}
          onClose={() => setEditor((e) => (e ? { ...e, open: false } : e))}
          onSaved={(d) => setEditor((e) => (e ? { ...e, detail: d } : e))}
        />
      )}
      <ActivateDrawer
        priceList={activating}
        onClose={() => setActivating(null)}
        onActivated={() => {
          setActivating(null);
          setSelectedId(null);
        }}
      />
      {canDeclarePrice && (
        <DoorPricePresetDrawer
          doorId={forDoor}
          onClose={closeForDoor}
          onOpenEditor={(detail, pendingItem) => setEditor({ detail, open: true, pendingItem })}
          onCreateList={(supplierId) => {
            closeForDoor();
            setForm({ detail: null, supplierId });
          }}
          onActivate={can('supplier_price:activate') ? setActivating : undefined}
        />
      )}
      <PriceListImportDrawer
        isOpen={importing}
        onClose={() => setImporting(false)}
        onImported={(d) => {
          setImporting(false);
          setSelectedId(d.id);
        }}
      />
    </div>
  );
}
