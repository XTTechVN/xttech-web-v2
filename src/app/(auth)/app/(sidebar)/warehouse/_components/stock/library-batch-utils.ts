import { toBackendUnit, toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { Accessory, Brand, BrandColor, ProfileBar, WarehouseItemCreatePayload, WarehouseItemType } from '@/types';

export const WAREHOUSE_FORM_TYPES: { value: WarehouseItemType; label: string; unit: string }[] = [
  { value: 'profile', label: 'Nhôm thanh', unit: 'Cây' },
  { value: 'accessory', label: 'Phụ kiện', unit: 'Bộ' },
  { value: 'consumable', label: 'Vật tư phụ', unit: 'Cái' },
];

export const pickLibItem = <T extends { id: number }>(list: T[] | undefined, sel: string, prefer?: (x: T) => boolean) =>
  list?.find((x) => String(x.id) === sel) ?? (prefer && list?.find(prefer)) ?? list?.[0];

export interface LibraryCandidate {
  id: number;
  code: string;
  name: string;
  unit: string;
  lengthMm?: number;
  costPrice: number;
  hint: string;
  profileBarId?: number;
  colorId?: number;
}

export interface BatchCommonInput {
  minStockLevel: number;
  currentStock: number;
  location?: string;
}

const MAX_CODE_LEN = 100;
const MAX_NAME_LEN = 255;

export const normalizeWarehouseCode = (raw: string) => raw.trim().toUpperCase().slice(0, MAX_CODE_LEN);
export const normalizeWarehouseName = (raw: string) => raw.trim().slice(0, MAX_NAME_LEN);

export function profileToCandidate(
  profile: ProfileBar,
  brand?: Brand | null,
  color?: BrandColor | null,
): LibraryCandidate {
  const pricePerKg = color?.pricePerKg && color.pricePerKg > 0 ? color.pricePerKg : 150000;
  const code = normalizeWarehouseCode(`${profile.code}${color ? `_${color.code || color.name.trim()}` : ''}`);
  const name = normalizeWarehouseName(`${profile.name}${brand ? ` [${brand.name}]` : ''}${color ? ` (${color.name})` : ''}`);
  const lengthMm = profile.barLengthMm || 6000;
  const costPrice = Math.round((profile.weightPerM || 1.25) * 6 * pricePerKg);

  return {
    id: profile.id,
    code,
    name,
    unit: 'Cây',
    lengthMm,
    costPrice,
    hint: `${profile.weightPerM || 0} kg/m · ${lengthMm} mm`,
    profileBarId: profile.id,
    colorId: color?.id,
  };
}

export function accessoryToCandidate(accessory: Accessory): LibraryCandidate {
  return {
    id: accessory.id,
    code: normalizeWarehouseCode(accessory.code || `ACC-${accessory.id}`),
    name: normalizeWarehouseName(accessory.name),
    unit: toDisplayUnit(accessory.unit || 'pcs'),
    costPrice: Math.round(accessory.costPrice || 0),
    hint: accessory.unit ? `ĐVT: ${toDisplayUnit(accessory.unit)}` : 'Phụ kiện',
  };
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
    costPrice: singleOverride ? Number(costOverride) || 0 : c.costPrice,
    minStockLevel: common.minStockLevel,
    currentStock: common.currentStock,
    location: common.location || undefined,
  }));
}
