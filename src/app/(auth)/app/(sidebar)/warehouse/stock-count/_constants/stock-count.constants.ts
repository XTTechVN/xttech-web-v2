import type { FilterGroup } from '@/components-remake';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config';

export const STOCK_COUNT_PAGE_SIZE = 50;

/** Mặt hàng không xác định được hãng */
export const STOCK_COUNT_NO_BRAND = 'Chưa rõ hãng';

const TYPE_GROUP: FilterGroup = {
  key: 'type',
  label: 'Phân loại',
  options: Object.entries(WAREHOUSE_ITEM_TYPE_MAP).map(([value, label]) => ({ value, label })),
};

const STATE_GROUPS: FilterGroup[] = [
  {
    key: 'stock',
    label: 'Tồn kho',
    options: [
      { value: 'in', label: 'Còn tồn' },
      { value: 'empty', label: 'Tồn bằng 0' },
    ],
  },
  {
    key: 'ledger',
    label: 'Nhập xuất',
    options: [
      { value: 'none', label: 'Chưa nhập xuất' },
      { value: 'has', label: 'Đã có nhập xuất' },
    ],
  },
];

/** Danh sách hãng lấy từ chính các mặt hàng đang có trong kho; "Chưa rõ hãng" đứng cuối */
export function buildStockCountFilterGroups(brands: string[]): FilterGroup[] {
  const names = [...new Set(brands)].sort(
    (a, b) => Number(a === STOCK_COUNT_NO_BRAND) - Number(b === STOCK_COUNT_NO_BRAND) || a.localeCompare(b, 'vi'),
  );
  return [TYPE_GROUP, { key: 'brand', label: 'Hãng', options: names.map((name) => ({ value: name, label: name })) }, ...STATE_GROUPS];
}

/** Số dòng lỗi liệt kê dưới nút gửi; còn lại chỉ nêu số lượng */
export const STOCK_COUNT_LISTED_PROBLEMS = 5;

/** Tiêu đề cột của file Excel cân kho; khi đọc lại, so đúng theo tên cột */
export const STOCK_COUNT_EXCEL_HEADERS = {
  code: 'Mã vật tư',
  name: 'Tên',
  unit: 'ĐVT',
  system: 'Tồn hệ thống',
  reserved: 'Giữ chỗ',
  counted: 'Số thực tế',
  price: 'Đơn giá',
  note: 'Ghi chú',
} as const;

export const STOCK_COUNT_EXCEL_COLUMN_WIDTHS = [18, 45, 8, 14, 10, 14, 14, 30];
