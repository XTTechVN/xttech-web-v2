// Quy tắc mã / tên / giá gợi ý khi đưa vật tư thư viện vào kho (dùng chung cho form kho và phiếu nhập)
import type { Accessory, Brand, BrandColor, ProfileBar } from '@/types';
import { toDisplayUnit } from './unit-mapping';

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

const MAX_CODE_LEN = 100;
const MAX_NAME_LEN = 255;

export const normalizeWarehouseCode = (raw: string) => raw.trim().toUpperCase().slice(0, MAX_CODE_LEN);
export const normalizeWarehouseName = (raw: string) => raw.trim().slice(0, MAX_NAME_LEN);

export function profileToCandidate(
  profile: Pick<ProfileBar, 'id' | 'code' | 'name' | 'barLengthMm' | 'weightPerM'>,
  brand?: Pick<Brand, 'name'> | null,
  color?: Pick<BrandColor, 'id' | 'code' | 'name' | 'pricePerKg'> | null,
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

export function accessoryToCandidate(accessory: Pick<Accessory, 'id' | 'code' | 'name' | 'unit' | 'costPrice'>): LibraryCandidate {
  return {
    id: accessory.id,
    code: normalizeWarehouseCode(accessory.code || `ACC-${accessory.id}`),
    name: normalizeWarehouseName(accessory.name),
    unit: toDisplayUnit(accessory.unit || 'pcs'),
    costPrice: Math.round(accessory.costPrice || 0),
    hint: accessory.unit ? `ĐVT: ${toDisplayUnit(accessory.unit)}` : 'Phụ kiện',
  };
}
