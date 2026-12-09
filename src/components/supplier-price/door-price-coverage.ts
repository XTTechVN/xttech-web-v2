import type { DoorPriceCoverage, SupplierDoorBrief, SupplierPriceCatalog } from '@/types';
import { getApplicableBases } from './supplier-price-checklist';

/** Kết quả tra bảng giá đang hiệu lực của một NCC: `missing` = NCC chưa có bảng (Backend 404), `unknown` = chưa biết (đang tải, không quyền, lỗi khác) */
export type CatalogLookup = { state: 'ready'; catalog: SupplierPriceCatalog } | { state: 'missing' } | { state: 'unknown' };

type DoorForCoverage = Pick<SupplierDoorBrief, 'code' | 'productType' | 'referenceCostPerSqm'>;

/** NCC có bảng giá đang hiệu lực (table/missing). reference/none = chưa có, unknown = chưa biết */
export const hasActivePriceList = (coverage: DoorPriceCoverage | undefined): boolean => coverage === 'table' || coverage === 'missing';

/** Đơn giá/m² chỉ có nghĩa khi NCC chưa có bảng giá hiệu lực; chưa biết (không quyền, lỗi) thì vẫn hiện như cũ */
export const shouldShowReferenceCost = (coverage: DoorPriceCoverage | undefined): boolean => !hasActivePriceList(coverage);

/**
 * Mẫu cửa này có giá chưa. Khớp cách Backend chọn giá: đơn giá/m² chỉ dùng khi NCC KHÔNG có bảng giá đang hiệu lực;
 * có bảng thì chỉ tính theo bảng. Chưa kiểm ô giá còn trống ("báo giá riêng") vì catalog không có ô giá.
 */
export function getDoorPriceCoverage(door: DoorForCoverage, lookup: CatalogLookup): DoorPriceCoverage {
  if (lookup.state === 'unknown') return 'unknown';
  if (lookup.state === 'missing') {
    // null = bị che theo quyền: chưa biết có đơn giá/m² hay không
    if (door.referenceCostPerSqm === null) return 'unknown';
    return door.referenceCostPerSqm > 0 ? 'reference' : 'none';
  }
  return getApplicableBases(lookup.catalog.items, door).length > 0 ? 'table' : 'missing';
}
