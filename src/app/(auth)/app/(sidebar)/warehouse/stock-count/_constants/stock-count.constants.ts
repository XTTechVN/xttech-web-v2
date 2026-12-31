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
export function buildStockCountFilterGroups(brands: string[], categoryGroup: FilterGroup): FilterGroup[] {
  const names = [...new Set(brands)].sort(
    (a, b) => Number(a === STOCK_COUNT_NO_BRAND) - Number(b === STOCK_COUNT_NO_BRAND) || a.localeCompare(b, 'vi'),
  );
  return [
    TYPE_GROUP,
    categoryGroup,
    { key: 'brand', label: 'Hãng', options: names.map((name) => ({ value: name, label: name })) },
    ...STATE_GROUPS,
  ];
}

/** Tab xem: mọi mặt hàng, dòng đã đếm, dòng còn thiếu giá hoặc có lỗi */
export type StockCountView = 'all' | 'counted' | 'fix';

export const STOCK_COUNT_VIEWS: { value: StockCountView; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'counted', label: 'Đã đếm' },
  { value: 'fix', label: 'Cần sửa' },
];

export const STOCK_COUNT_VIEW_EMPTY_TEXT: Record<Exclude<StockCountView, 'all'>, string> = {
  counted: 'Chưa đếm mặt hàng nào.',
  fix: 'Không có dòng nào cần sửa.',
};

/** Chừa chỗ cho thanh ghim đỉnh và đáy khi con trỏ được đưa tới ô */
export const STOCK_COUNT_INPUT_SCROLL_MARGIN = 'scroll-mb-64 scroll-mt-32 lg:scroll-mb-40 lg:scroll-mt-28';

export const STOCK_COUNT_REASON_SUGGESTIONS = ['Kiểm kê cuối tháng', 'Khai tồn đầu kỳ'];

/** Tiêu đề cột của file Excel cân kho; khi đọc lại, so đúng theo tên cột */
export const STOCK_COUNT_EXCEL_HEADERS = {
  code: 'Mã vật tư',
  name: 'Tên',
  group: 'Nhóm / Hệ',
  unit: 'ĐVT',
  system: 'Tồn hệ thống',
  reserved: 'Giữ chỗ',
  counted: 'Số thực tế',
  price: 'Đơn giá',
  note: 'Ghi chú',
} as const;

export const STOCK_COUNT_EXCEL_COLUMN_WIDTHS = [18, 45, 24, 8, 14, 10, 14, 14, 30];
