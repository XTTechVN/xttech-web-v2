import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getActiveSupplierPriceCatalog } from '@/actions';
import { SUPPLIER_PRICE_ACTIVE_KEY } from '@/config';
import type { DoorPriceCoverage, SupplierDoorBrief } from '@/types';
import { type CatalogLookup, getDoorPriceCoverage } from './door-price-coverage';
import { useCanViewSupplierPrice } from './use-active-price-catalog';

type DoorInput = Pick<SupplierDoorBrief, 'id' | 'supplierId' | 'code' | 'productType' | 'referenceCostPerSqm'>;

const isNotFound = (err: unknown) => (err as { response?: { status?: number } } | null)?.response?.status === 404;

/**
 * Tình trạng giá theo từng mẫu cửa đang hiển thị (khóa doorId). Mỗi NCC một truy vấn, dùng chung khóa
 * [SUPPLIER_PRICE_ACTIVE_KEY, supplierId] với useActivePriceCatalog nên chung cache.
 */
export function useDoorPriceCoverage(doors: DoorInput[]): Map<number, DoorPriceCoverage> {
  const canView = useCanViewSupplierPrice();
  const supplierIds = useMemo(() => Array.from(new Set(doors.map((d) => d.supplierId))), [doors]);

  const lookups = useQueries({
    queries: supplierIds.map((supplierId) => ({
      queryKey: [SUPPLIER_PRICE_ACTIVE_KEY, supplierId],
      queryFn: () => getActiveSupplierPriceCatalog(supplierId),
      enabled: canView,
      staleTime: 60_000,
      retry: false,
    })),
    combine: (results) =>
      results.map((r): CatalogLookup => {
        if (r.data) return { state: 'ready', catalog: r.data };
        return r.isError && isNotFound(r.error) ? { state: 'missing' } : { state: 'unknown' };
      }),
  });

  return useMemo(() => {
    const bySupplier = new Map<number, CatalogLookup>(supplierIds.map((id, i) => [id, lookups[i]]));
    return new Map(doors.map((d) => [d.id, getDoorPriceCoverage(d, bySupplier.get(d.supplierId) ?? { state: 'unknown' })]));
  }, [doors, supplierIds, lookups]);
}
