import type { DoorPricePreset } from '@/config';
import type { SupplierDoor, SupplierPriceItem, SupplierProductType } from '@/types';
import { DOOR_PRICE_CODE_PREFIX, DOOR_PRICE_NAME_PREFIX } from '../../_constants/supplier-price-lists.constants';
import { createEmptyItem } from '../editor/editor.constants';

interface Options {
  name?: string;
  /** Bắt buộc khi mẫu cửa chưa phân loại: không đoán `single` */
  productType?: SupplierProductType | null;
  /** Giá của kiểu "một giá cố định" (>= 0) */
  price?: number | null;
}

/** Mã mục duy nhất trong bảng giá (uq list+code): GIA-<MÃ CỬA>, trùng thì thêm -2, -3... */
export function buildItemCode(doorCode: string, existingCodes: string[]): string {
  const slug = doorCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'CUA';
  const base = `${DOOR_PRICE_CODE_PREFIX}-${slug}`.slice(0, 54);
  const taken = new Set(existingCodes.map((c) => c.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`.toLowerCase())) n += 1;
  return `${base}-${n}`;
}

/**
 * Mục giá cơ bản cho một mẫu cửa. Dựa trên createEmptyItem; phạm vi áp dụng = đúng mã mẫu cửa (so khớp theo tiền tố ở Backend).
 * Kiểu bảng bậc để một ô "trở lên" chưa có giá, người dùng điền tiếp trong trình soạn.
 */
export function buildPresetItem(
  preset: DoorPricePreset,
  door: Pick<SupplierDoor, 'code' | 'name' | 'productType'>,
  existingCodes: string[],
  options: Options = {},
): SupplierPriceItem {
  const base = createEmptyItem('base', existingCodes.length);
  const price = preset === 'fixed' ? (options.price ?? null) : null;
  return {
    ...base,
    code: buildItemCode(door.code, existingCodes),
    name: options.name?.trim() || `${DOOR_PRICE_NAME_PREFIX} ${door.name}`,
    productType: door.productType ?? options.productType ?? null,
    xAxis: preset === 'fixed' ? null : 'door_width',
    yAxis: preset === 'area' ? 'door_height' : null,
    appliesTo: { codePrefixes: [door.code] },
    tiers: [{ variantKey: null, xMax: null, yMax: null, price }],
  };
}

/** Mã của các mẫu cửa khác cùng NCC sẽ khớp tiền tố `door.code` (vd A1 áp cho cả A10, A12) */
export function findPrefixCollisions(door: Pick<SupplierDoor, 'id' | 'code'>, others: Pick<SupplierDoor, 'id' | 'code'>[]): string[] {
  const prefix = door.code.toLowerCase();
  return others.filter((o) => o.id !== door.id && o.code.toLowerCase().startsWith(prefix)).map((o) => o.code);
}
