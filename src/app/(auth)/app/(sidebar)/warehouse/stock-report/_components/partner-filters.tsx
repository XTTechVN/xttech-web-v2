'use client';

import { useQuery } from '@tanstack/react-query';
import { getAccessoryCategories, getBrands, getWarehouseSuppliers } from '@/actions';
import { Select } from '@/components-remake';
import { useCan } from '@/hooks';

interface Props {
  categoryId: string;
  brandId: string;
  supplierId: string;
  onCategoryChange: (value: string) => void;
  onBrandChange: (value: string) => void;
  onSupplierChange: (value: string) => void;
}

// Lọc theo nhóm phụ kiện, hãng và nhà cung cấp; thiếu quyền xem danh sách nào thì ẩn ô đó
export function PartnerFilters({ categoryId, brandId, supplierId, onCategoryChange, onBrandChange, onSupplierChange }: Props) {
  const { can } = useCan();
  const categories = useQuery({
    queryKey: ['accessory-categories', 'stock-report-filter'],
    queryFn: () => getAccessoryCategories({ limit: 500 }),
    enabled: can('catalog:read'),
  });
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
          label="Nhóm phụ kiện"
          searchable
          placeholder="Tất cả"
          clearLabel="Tất cả"
          loading={categories.isLoading}
          value={categoryId}
          options={(categories.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.name, hint: c.code }))}
          onChange={onCategoryChange}
        />
      )}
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
