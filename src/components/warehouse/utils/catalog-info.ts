// Thông tin danh mục vật tư của mặt hàng kho, dùng chung cho danh sách tồn và cân kho
import type { FilterGroup, SelectOption } from '@/components-remake';
import { WAREHOUSE_CATALOG_STATE_MAP } from '@/config/warehouse';
import { ACCESSORY_COLOR_MAP, type WarehouseItem } from '@/types';
import { toBackendUnit } from './unit-mapping';

/** Nhóm phụ kiện, hoặc hệ nhôm với thanh profile; null khi chưa có */
export const getItemGroupName = (item: Pick<WarehouseItem, 'categoryName' | 'seriesName'>) =>
  item.categoryName || item.seriesName || null;

/** Màu phụ kiện lưu mã tiếng Anh (black...) thì dịch; màu hệ nhôm giữ nguyên tên */
export const getItemColorLabel = ({ colorName }: Pick<WarehouseItem, 'colorName'>) =>
  colorName ? (ACCESSORY_COLOR_MAP[colorName.toLowerCase()] ?? colorName) : null;

// "Cái" (pcs) và "Chiếc" (unit) coi là một đơn vị khi so với danh mục
const unitKey = (unit: string) => {
  const code = toBackendUnit(unit);
  return code === 'unit' ? 'pcs' : code;
};
export const isSameUnit = (a: string, b: string) => unitKey(a) === unitKey(b);

const sortByLabel = (options: SelectOption[]) => options.sort((a, b) => a.label.localeCompare(b.label, 'vi'));

/** Lựa chọn lấy từ chính các mặt hàng đang có trong kho, không cần quyền xem danh mục */
export function buildCategoryFilterGroup(items: WarehouseItem[]): FilterGroup {
  const names = new Map<string, string>();
  items.forEach((i) => {
    if (i.categoryId != null && i.categoryName) names.set(String(i.categoryId), i.categoryName);
  });
  return { key: 'category', label: 'Nhóm phụ kiện', options: sortByLabel([...names].map(([value, label]) => ({ value, label }))) };
}

/** Bộ lọc Nhóm phụ kiện, Hãng và trạng thái gắn danh mục của danh sách tồn */
export function buildCatalogFilterGroups(items: WarehouseItem[]): FilterGroup[] {
  const brands = new Set(items.flatMap((i) => (i.brandName ? [i.brandName] : [])));
  return [
    buildCategoryFilterGroup(items),
    { key: 'brand', label: 'Hãng', options: sortByLabel([...brands].map((name) => ({ value: name, label: name }))) },
    {
      key: 'catalog',
      label: 'Danh mục vật tư',
      options: Object.entries(WAREHOUSE_CATALOG_STATE_MAP).map(([value, label]) => ({ value, label })),
    },
  ];
}

export const matchesCatalogFilters = (item: WarehouseItem, filters: Record<string, string>) =>
  (!filters.category || String(item.categoryId) === filters.category) &&
  (!filters.brand || item.brandName === filters.brand) &&
  (!filters.catalog || item.catalogState === filters.catalog);
