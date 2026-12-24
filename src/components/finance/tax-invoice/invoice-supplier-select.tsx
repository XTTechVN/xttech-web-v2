'use client';

import { useQuery } from '@tanstack/react-query';
import { getWarehouseSuppliers } from '@/actions/warehouse';
import { Select } from '@/components-remake';
import { useCan } from '@/hooks';
import type { WarehouseSupplier } from '@/types';

interface Props {
  value: number | null;
  /** Tên đã lưu, để vẫn hiện khi NCC nằm ngoài danh sách tải về */
  currentName?: string | null;
  /** Nhãn của lựa chọn trống; null: không cho bỏ chọn */
  emptyLabel?: string | null;
  /** null: chọn lựa chọn trống */
  onChange: (supplier: WarehouseSupplier | null) => void;
}

function useSupplierList() {
  const { can } = useCan();
  return useQuery({
    queryKey: ['finance', 'lookups', 'suppliers'],
    queryFn: () => getWarehouseSuppliers({ limit: 200 }),
    enabled: can('warehouse_supplier:read'),
    staleTime: 60_000,
  });
}

/** Tên nhà cung cấp theo id; null khi không nằm trong danh sách tải được */
export function useSupplierName(id: number | null): string | null {
  const { data } = useSupplierList();
  return data?.items.find((s) => s.id === id)?.name ?? null;
}

/** Ô chọn nhà cung cấp (hóa đơn đầu vào, đơn đặt kính) */
export function InvoiceSupplierSelect({ value, currentName, emptyLabel = '-- Tự nhập tay --', onChange }: Props) {
  const { data } = useSupplierList();
  const suppliers = data?.items ?? [];
  const isMissing = value !== null && !suppliers.some((s) => s.id === value);

  return (
    <Select
      label="Nhà cung cấp"
      side
      searchable
      value={value ? String(value) : ''}
      options={[
        ...(emptyLabel === null ? [] : [{ value: '', label: emptyLabel }]),
        ...(isMissing ? [{ value: String(value), label: currentName || 'Nhà cung cấp đã khớp' }] : []),
        ...suppliers.map((s) => ({ value: String(s.id), label: `${s.code} - ${s.name}` })),
      ]}
      onChange={(v) => onChange(suppliers.find((s) => s.id === Number(v)) ?? null)}
    />
  );
}
