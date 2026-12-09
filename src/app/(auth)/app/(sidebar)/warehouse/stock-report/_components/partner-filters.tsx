'use client';

import { useQuery } from '@tanstack/react-query';
import { getBrands, getWarehouseSuppliers } from '@/actions';
import { Select } from '@/components-remake';
import { useCan } from '@/hooks';

interface Props {
  brandId: string;
  supplierId: string;
  onBrandChange: (value: string) => void;
  onSupplierChange: (value: string) => void;
}

// Lọc theo hãng và nhà cung cấp; thiếu quyền xem danh sách nào thì ẩn ô đó
export function PartnerFilters({ brandId, supplierId, onBrandChange, onSupplierChange }: Props) {
  const { can } = useCan();
  const brands = useQuery({
    queryKey: ['brands', 'stock-report-filter'],
    queryFn: () => getBrands({ limit: 200 }),
    enabled: can('catalog:read'),
  });
  const suppliers = useQuery({
    queryKey: ['warehouse', 'suppliers', 'stock-report-filter'],
    queryFn: () => getWarehouseSuppliers({ limit: 200 }),
    enabled: can('warehouse_supplier:read'),
  });

  return (
    <>
      {can('catalog:read') && (
        <Select
          label="Hãng"
          searchable
          placeholder="Tất cả"
          clearLabel="Tất cả"
          loading={brands.isLoading}
          value={brandId}
          options={(brands.data?.items ?? []).map((b) => ({ value: String(b.id), label: b.name, hint: b.code }))}
          onChange={onBrandChange}
        />
      )}
      {can('warehouse_supplier:read') && (
        <Select
          label="Nhà cung cấp"
          searchable
          placeholder="Tất cả"
          clearLabel="Tất cả"
          loading={suppliers.isLoading}
          value={supplierId}
          options={(suppliers.data?.items ?? []).map((s) => ({ value: String(s.id), label: s.name }))}
          onChange={onSupplierChange}
        />
      )}
    </>
  );
}
