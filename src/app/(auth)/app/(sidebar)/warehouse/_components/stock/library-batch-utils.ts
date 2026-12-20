import type { LibraryCandidate } from '@/components/warehouse/utils/library-candidates';
import { toBackendUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseItemCreatePayload, WarehouseItemType } from '@/types';

export const WAREHOUSE_FORM_TYPES: { value: WarehouseItemType; label: string; unit: string }[] = [
  { value: 'profile', label: 'Nhôm thanh', unit: 'Cây' },
  { value: 'accessory', label: 'Phụ kiện', unit: 'Bộ' },
  { value: 'consumable', label: 'Vật tư phụ', unit: 'Cái' },
];

/** Mặt hàng chưa có phiếu duyệt: giá tồn đầu và giá vốn là một */
export const costFields = (value: string | number) => {
  const price = Math.round(Number(value) || 0);
  return { costPrice: price, openingUnitCost: price };
};

export const pickLibItem = <T extends { id: number }>(list: T[] | undefined, sel: string, prefer?: (x: T) => boolean) =>
  list?.find((x) => String(x.id) === sel) ?? (prefer && list?.find(prefer)) ?? list?.[0];

export interface BatchCommonInput {
  minStockLevel: number;
  currentStock: number;
  location?: string;
}

export function buildBatchPayloads(
  candidates: LibraryCandidate[],
  itemType: 'profile' | 'accessory',
  common: BatchCommonInput,
  costOverride?: string | null,
): WarehouseItemCreatePayload[] {
  const singleOverride = candidates.length === 1 && costOverride !== null && costOverride !== undefined;
  return candidates.map((c) => ({
    itemCode: c.code,
    itemName: c.name,
    itemType,
    unit: toBackendUnit(c.unit),
    profileBarId: itemType === 'profile' ? c.profileBarId ?? null : null,
    colorId: itemType === 'profile' ? c.colorId ?? null : null,
    standardLengthMm: itemType === 'profile' ? c.lengthMm || 6000 : undefined,
    ...costFields(singleOverride ? (costOverride ?? 0) : c.costPrice),
    minStockLevel: common.minStockLevel,
    currentStock: common.currentStock,
    location: common.location || undefined,
  }));
}
