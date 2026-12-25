'use client';

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { deleteSupplierItemMapping, getSupplierItemMappings } from '@/actions/finance';
import { Button, ConfirmDelete, DrawerBody, DrawerFooter, DrawerHeader, IconAction, SearchField, SideDrawer, TabState } from '@/components-remake';
import { useCan } from '@/hooks';
import useDebounce from '@/hooks/use-debounce';
import type { SupplierItemMapping } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';

const PAGE_SIZE = 20;

function MappingList({ supplierId }: { supplierId: number }) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [deleting, setDeleting] = useState<SupplierItemMapping | null>(null);
  const term = useDebounce(search, 300);

  const query = useQuery({
    queryKey: ['finance', 'supplier-item-mappings', supplierId, term, offset],
    queryFn: () => getSupplierItemMappings({ supplierId, search: term || undefined, limit: PAGE_SIZE, offset }),
    placeholderData: keepPreviousData,
  });
  const items = query.data?.items ?? [];
  const total = query.data?.meta?.total ?? 0;

  const remove = useMutation({
    mutationFn: (id: number) => deleteSupplierItemMapping(id),
    onSuccess: () => {
      showSuccessToast('Đã xóa ghép mã');
      setDeleting(null);
      // Xóa dòng cuối của trang thì lùi một trang
      if (items.length === 1 && offset > 0) setOffset(offset - PAGE_SIZE);
      void queryClient.invalidateQueries({ queryKey: ['finance', 'supplier-item-mappings'] });
    },
    onError: (e) => showErrorToast(e, 'Không thể xóa ghép mã'),
  });

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <SearchField
            label="Tìm ghép mã"
            placeholder="Tên, mã trên hóa đơn..."
            value={search}
            onChange={(v) => {
              setSearch(v);
              setOffset(0);
            }}
          />
          <TabState loading={query.isLoading} error={query.isError} onRetry={() => query.refetch()} empty={items.length === 0} emptyText="Chưa có ghép mã nào.">
            <ul className="divide-y divide-slate-100">
              {items.map((m) => (
                <li key={m.id} className="flex items-start gap-2 py-2 text-sm">
                  <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <p className="text-slate-900">{[m.invoiceItemCode, m.invoiceItemName].filter(Boolean).join(' · ')}</p>
                    <p className="text-xs text-slate-500">
                      1 {m.invoiceUnit || 'đơn vị'} = {m.conversionFactor.toLocaleString('vi-VN')} × {m.warehouseItemCode} {m.warehouseItemName}
                    </p>
                  </div>
                  {can('finance_voucher:update') && (
                    <IconAction label="Xóa ghép mã" danger onClick={() => setDeleting(m)}>
                      <Trash2 size={16} />
                    </IconAction>
                  )}
                </li>
              ))}
            </ul>
          </TabState>
        </div>
      </DrawerBody>
      {total > PAGE_SIZE && (
        <DrawerFooter>
          <div className="flex items-center justify-between gap-2 text-xs tabular-nums text-slate-500">
            <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
              Trước
            </Button>
            <span>
              {offset + 1}-{offset + items.length} / {total}
            </span>
            <Button variant="outline" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}>
              Sau
            </Button>
          </div>
        </DrawerFooter>
      )}
      {/* Trên drawer con (z-51) */}
      <ConfirmDelete containerClassName="z-[55]" isOpen={Boolean(deleting)} title="Xóa ghép mã" pending={remove.isPending} onClose={() => setDeleting(null)} onConfirm={() => deleting && remove.mutate(deleting.id)}>
        Xóa ghép mã của <strong>{deleting?.invoiceItemName}</strong>?
      </ConfirmDelete>
    </>
  );
}

export function MappingsSideDrawer({ isOpen, supplierId, onClose }: { isOpen: boolean; supplierId: number; onClose: () => void }) {
  return (
    <SideDrawer isOpen={isOpen} onClose={onClose} label="Ghép mã đã nhớ">
      <div className="flex min-h-0 flex-1 flex-col md:w-105">
        <DrawerHeader compact title="Ghép mã đã nhớ" onClose={onClose} />
        {isOpen && <MappingList supplierId={supplierId} />}
      </div>
    </SideDrawer>
  );
}
