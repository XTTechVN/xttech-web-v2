import type { SupplierPriceCatalog, SupplierPriceCatalogDoor, SupplierPriceItemMeta } from '@/types';

// Mục giá áp cho từng mẫu cửa: đọc nguyên `catalog.doors` do Backend tính (một nguồn luật cho picker, Tính thử,
// tình trạng giá và drawer mẫu cửa). FE không tự khớp tiền tố mã / loại sản phẩm / liên kết đích danh.

type Catalog = SupplierPriceCatalog | null | undefined;

const pickByCodes = (items: SupplierPriceItemMeta[], codes: string[]): SupplierPriceItemMeta[] => {
  const wanted = new Set(codes);
  return items.filter((i) => wanted.has(i.code));
};

const usesWallThickness = (item: SupplierPriceItemMeta) => item.xAxis === 'wall_thickness' || item.yAxis === 'wall_thickness';

/** Mục của mẫu cửa trong catalog; null khi không có mẫu cửa hoặc mẫu không có trong catalog (cache cũ, mẫu vừa tạo) */
export function getCatalogDoor(catalog: Catalog, doorId: number | null | undefined): SupplierPriceCatalogDoor | null {
  if (!catalog || !doorId) return null;
  return catalog.doors.find((d) => d.supplierDoorId === doorId) ?? null;
}

/**
 * Sản phẩm cơ bản người dùng chọn tay được (`baseItemCodes`): dropdown "Sản phẩm cơ bản".
 * Không có mẫu cửa (cửa tự nhập) hoặc mẫu chưa có trong catalog: mọi mục base, Backend kiểm lại khi tính.
 */
export function getDoorBases(catalog: Catalog, doorId: number | null | undefined): SupplierPriceItemMeta[] {
  if (!catalog) return [];
  const door = getCatalogDoor(catalog, doorId);
  return door ? pickByCodes(catalog.items, door.baseItemCodes) : catalog.items.filter((i) => i.kind === 'base');
}

/** Sản phẩm cơ bản Backend tự chọn cho mẫu cửa (`autoBaseItemCodes`): nguồn của nhãn tình trạng giá */
export function getDoorAutoBases(catalog: Catalog, doorId: number | null | undefined): SupplierPriceItemMeta[] {
  const door = getCatalogDoor(catalog, doorId);
  return catalog && door ? pickByCodes(catalog.items, door.autoBaseItemCodes) : [];
}

/** Mã khoản phát sinh người dùng chọn được cho mẫu cửa; null = không lọc (không có mẫu cửa / chưa có trong catalog) */
export function getDoorSurchargeCodes(catalog: Catalog, doorId: number | null | undefined): string[] | null {
  return getCatalogDoor(catalog, doorId)?.surchargeItemCodes ?? null;
}

/**
 * Có cần hỏi độ dày tường: theo mẫu cửa (Backend tính), không có mẫu thì theo cả bảng giá;
 * hoặc khi một mục đang chọn (sản phẩm cơ bản / phát sinh) tra giá theo độ dày tường.
 */
export function needsWallThickness(catalog: Catalog, doorId: number | null | undefined, chosenCodes: string[]): boolean {
  if (!catalog) return false;
  if (getCatalogDoor(catalog, doorId)?.requiresWallThickness ?? catalog.requiresWallThickness) return true;
  const chosen = new Set(chosenCodes);
  return catalog.items.some((i) => chosen.has(i.code) && usesWallThickness(i));
}
