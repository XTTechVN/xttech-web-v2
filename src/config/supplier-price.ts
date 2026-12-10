import type { TagTone } from '@/components-remake';
import type {
  PriceAppliesScope,
  PriceApplyMode,
  PriceAxis,
  PriceItemCategory,
  PriceItemKind,
  PriceUnit,
  PriceWarningCode,
  DoorPriceCoverage,
  SupplierPriceStatus,
  SupplierProductType,
} from '@/types';

// Nhãn tiếng Việt cho mã tiếng Anh của bảng giá đại lý NCC. Chỉ dịch ở đây, không so sánh chuỗi tiếng Việt.
// Nhãn đơn vị / trục / nhóm phát sinh khớp nhãn Excel của BE (`app/utils/supplier_price_excel.py`) để người dùng thấy một tên.

/** Phiên bản nội dung bảng giá mà FE này hiểu đủ trường (BE `CONTENT_VERSION`); action lưu / nhập tự gắn vào body */
export const SUPPLIER_PRICE_CONTENT_VERSION = 2;

export const SUPPLIER_PRICE_STATUS_MAP: Record<SupplierPriceStatus, { label: string; tone: TagTone }> = {
  draft: { label: 'Bản nháp', tone: 'amber' },
  active: { label: 'Đang hiệu lực', tone: 'green' },
  archived: { label: 'Đã lưu trữ', tone: 'slate' },
};

export const SUPPLIER_PRICE_STATUS_OPTIONS = (Object.keys(SUPPLIER_PRICE_STATUS_MAP) as SupplierPriceStatus[]).map(
  (value) => ({ value, label: SUPPLIER_PRICE_STATUS_MAP[value].label }),
);

export const PRICE_ITEM_KIND_MAP: Record<PriceItemKind, string> = {
  base: 'Sản phẩm cơ bản',
  surcharge: 'Phát sinh',
};

export const SUPPLIER_PRODUCT_TYPE_MAP: Record<SupplierProductType, string> = {
  single: 'Cửa 1 cánh',
  double: 'Cửa 2 cánh',
  mother_child: 'Cửa mẹ bồng con',
  folding: 'Cửa xếp',
  sliding_1: 'Cửa lùa 1 cánh',
  sliding_2_in_opening: 'Cửa lùa 2 cánh (trong ô)',
  sliding_2_wall: 'Cửa lùa 2 cánh (cặp tường)',
  sliding_window: 'Cửa sổ lùa',
  sliding_frame: 'Khung lùa',
  door_frame: 'Khung bao',
  door_leaf: 'Cánh cửa',
  other: 'Khác',
};

export const SUPPLIER_PRODUCT_TYPE_OPTIONS = (Object.keys(SUPPLIER_PRODUCT_TYPE_MAP) as SupplierProductType[]).map(
  (value) => ({ value, label: SUPPLIER_PRODUCT_TYPE_MAP[value] }),
);

export const PRICE_ITEM_CATEGORY_MAP: Record<PriceItemCategory, string> = {
  frame: 'Khung bao',
  leaf_layout: 'Kiểu cánh',
  finish: 'Hoàn thiện / màu',
  arch: 'Cửa vòm',
  glass_pane: 'Ô kính',
  louver: 'Ô chớp',
  groove: 'Huỳnh / rãnh',
  strip: 'Chỉ nhôm',
  trim: 'Phào',
  fix_panel: 'Ô fix',
  fix_extra: 'Ô fix phát sinh',
  size_fee: 'Phí khổ lớn',
  hardware: 'Phụ kiện',
  cutout: 'Khoét',
  other: 'Khác',
};

export const PRICE_ITEM_CATEGORY_OPTIONS = (Object.keys(PRICE_ITEM_CATEGORY_MAP) as PriceItemCategory[]).map(
  (value) => ({ value, label: PRICE_ITEM_CATEGORY_MAP[value] }),
);

export const PRICE_AXIS_MAP: Record<PriceAxis, string> = {
  door_width: 'Rộng cửa',
  door_height: 'Cao cửa',
  line_perimeter: 'Chu vi / chiều dài đường',
  wall_thickness: 'Dày tường',
};

export const PRICE_AXIS_OPTIONS = (Object.keys(PRICE_AXIS_MAP) as PriceAxis[]).map((value) => ({
  value,
  label: PRICE_AXIS_MAP[value],
}));

/** Một nguồn đơn vị cho bảng giá NCC (không dùng chung với UNIT_MAP của phụ kiện / vật tư) */
export const PRICE_UNIT_MAP: Record<PriceUnit, string> = {
  set: 'Bộ',
  leaf: 'Cánh',
  stick: 'Cây',
  strip: 'Chỉ',
  pcs: 'Cái',
  opening: 'Ô',
  panel: 'Tấm',
  m2: 'm²',
  meter: 'Mét dài',
};

/** Dữ liệu giá có thể mang đơn vị FE chưa biết: hiện nguyên mã */
export const getPriceUnitLabel = (unit: string): string => (PRICE_UNIT_MAP as Record<string, string | undefined>)[unit] ?? unit;

export const PRICE_UNIT_OPTIONS = (Object.keys(PRICE_UNIT_MAP) as PriceUnit[]).map((value) => ({
  value,
  label: PRICE_UNIT_MAP[value],
}));

export const PRICE_APPLIES_SCOPE_MAP: Record<PriceAppliesScope, string> = {
  all: 'Mọi cửa',
  listed: 'Theo danh sách',
};

export const PRICE_APPLIES_SCOPE_OPTIONS = (Object.keys(PRICE_APPLIES_SCOPE_MAP) as PriceAppliesScope[]).map((value) => ({
  value,
  label: PRICE_APPLIES_SCOPE_MAP[value],
}));

export const PRICE_APPLY_MODE_MAP: Record<PriceApplyMode, string> = {
  manual: 'Người dùng chọn',
  auto: 'Tự cộng',
};

export const PRICE_APPLY_MODE_OPTIONS = (Object.keys(PRICE_APPLY_MODE_MAP) as PriceApplyMode[]).map((value) => ({
  value,
  label: PRICE_APPLY_MODE_MAP[value],
}));

export const PRICE_WARNING_MAP: Record<PriceWarningCode, { label: string; tone: TagTone }> = {
  SIZE_EXCEEDS_LIMIT: { label: 'Vượt giới hạn kích thước', tone: 'red' },
  TIER_OUT_OF_RANGE: { label: 'Ngoài bảng giá', tone: 'red' },
  TIER_MISSING: { label: 'Thiếu ô giá', tone: 'amber' },
  QUOTE_REQUIRED: { label: 'Báo giá riêng', tone: 'amber' },
  ITEM_LIMIT_EXCEEDED: { label: 'Mục vượt giới hạn', tone: 'amber' },
  REQUIRED_ADDON_MISSING: { label: 'Thiếu mục bắt buộc kèm theo', tone: 'amber' },
  OVERSIZE_FEE_ADDED: { label: 'Đã tự cộng phí khổ lớn', tone: 'blue' },
  NO_BASE_PRODUCT: { label: 'Chưa có sản phẩm cơ bản', tone: 'red' },
  MIN_AREA_APPLIED: { label: 'Tính theo diện tích tối thiểu', tone: 'blue' },
  WALL_THICKNESS_MISSING: { label: 'Thiếu độ dày tường', tone: 'red' },
  NEGATIVE_TOTAL: { label: 'Tổng giá âm', tone: 'red' },
  PRICE_LIST_OUTSIDE_EFFECTIVE_DATE: { label: 'Ngoài thời hạn hiệu lực', tone: 'amber' },
  ITEM_NOT_FOUND_IN_NEW_LIST: { label: 'Không có trong bảng giá mới', tone: 'amber' },
  RECALC_FAILED: { label: 'Không tính lại được, giữ giá cũ', tone: 'red' },
};

/** Mã cảnh báo FE chưa biết: hiện nguyên mã, màu trung tính */
export const getPriceWarningMeta = (code: string): { label: string; tone: TagTone } =>
  (PRICE_WARNING_MAP as Record<string, { label: string; tone: TagTone } | undefined>)[code] ?? { label: code, tone: 'slate' };

/** Mã lỗi API của bảng giá NCC (`details.code`) → thông báo cho người dùng */
export const PRICE_LIST_ERROR_MAP: Record<string, string> = {
  PRICE_LIST_REVISION_CONFLICT: 'Bảng giá vừa được người khác cập nhật. Hãy tải lại rồi sửa tiếp.',
  PRICE_LIST_CODE_VERSION_CONFLICT: 'Mã và phiên bản bảng giá này đã tồn tại.',
  PRICE_LIST_STATE_INVALID: 'Trạng thái bảng giá không cho phép thao tác này.',
  PRICE_LIST_INVALID: 'Bảng giá chưa đủ điều kiện kích hoạt. Xem danh sách lỗi kiểm tra.',
  PRICE_LIST_CONTENT_INVALID: 'Nội dung bảng giá không hợp lệ.',
  IMPORT_DUPLICATE: 'Tệp này đã được nhập cho nhà cung cấp.',
  SUPPLIER_TYPE_INVALID: 'Chỉ nhà cung cấp cửa nguyên bộ mới có bảng giá đại lý.',
  WRONG_STATE: 'Trạng thái bảng giá không cho phép thao tác này.',
  CLIENT_OUTDATED: 'Bảng giá dùng tính năng mà trang đang mở chưa hỗ trợ. Hãy tải lại trang rồi thử lại.',
  SUPPLIER_DOOR_MISMATCH: 'Có mẫu cửa áp dụng không thuộc nhà cung cấp của bảng giá.',
  PRICE_SELECTION_INVALID: 'Lựa chọn hạng mục không hợp lệ với bảng giá này.',
};

/** Mã lỗi của endpoint "Tính lại giá vốn theo bảng giá" của vị trí cửa (`details.code`) → thông báo tiếng Việt */
export const PRICE_RECALC_ERROR_MAP: Record<string, string> = {
  POSITION_NOT_OUTSOURCED: 'Chỉ cửa nhập nguyên bộ từ nhà cung cấp mới tính lại theo bảng giá.',
  POSITION_PRICE_LOCKED: 'Vị trí cửa đã vào hợp đồng đang cho phép sản xuất, không thể đổi giá vốn.',
  SUPPLIER_MISMATCH: 'Bảng giá không thuộc nhà cung cấp của vị trí cửa này.',
  COST_CONFIRMED: 'Giá vốn đã được xác nhận. Hãy chuyển về "Giá tạm tính" trước khi tính lại.',
  PRICE_LIST_NOT_ACTIVE: 'Bảng giá không còn hiệu lực. Hãy tải lại để lấy bảng giá mới nhất.',
  PRICE_LIST_NOT_FOUND: 'Nhà cung cấp chưa có bảng giá đang hiệu lực để tính lại.',
  PRICE_SELECTION_INVALID: 'Lựa chọn hạng mục không hợp lệ với bảng giá này.',
};

/** Chú thích một dòng dưới bảng giá của trình soạn */
export const PRICE_TIER_HINT = 'Ô giá trống = báo giá riêng · Ngưỡng gồm chính nó (≤), "dưới 2400" nhập 2399 · Giá 0 hợp lệ';

/** Nhãn tình trạng giá của mẫu cửa NCC (`unknown` không hiện nhãn) */
export const DOOR_PRICE_COVERAGE_MAP: Record<Exclude<DoorPriceCoverage, 'unknown'>, { label: string; tone: TagTone; hint: string }> = {
  table: { label: 'Đã có giá trong bảng', tone: 'green', hint: 'NCC có bảng giá đang hiệu lực và có sản phẩm giá áp dụng cho mẫu cửa này.' },
  reference: { label: 'Giá theo đơn giá/m²', tone: 'blue', hint: 'NCC chưa có bảng giá đang hiệu lực: giá chạy theo đơn giá/m² của mẫu cửa.' },
  missing: {
    label: 'Chưa có giá trong bảng',
    tone: 'amber',
    hint: 'NCC có bảng giá đang hiệu lực nhưng chưa có sản phẩm giá áp dụng cho mẫu cửa này: sẽ cần nhập tay giá vốn.',
  },
  none: { label: 'Chưa có giá', tone: 'slate', hint: 'NCC chưa có bảng giá đang hiệu lực và mẫu cửa chưa có đơn giá/m².' },
};

/** Nhãn kiểu giá khi khai báo giá cho một mẫu cửa */
export const DOOR_PRICE_PRESET_MAP = {
  fixed: { label: 'Một giá cố định cho cả bộ', hint: 'Mọi kích thước cùng một giá.' },
  width: { label: 'Bảng giá theo chiều rộng', hint: 'Giá thay đổi theo bậc chiều rộng cửa.' },
  area: { label: 'Bảng giá theo rộng × cao', hint: 'Giá thay đổi theo bậc chiều rộng và chiều cao.' },
} as const;

export type DoorPricePreset = keyof typeof DOOR_PRICE_PRESET_MAP;

export const DOOR_PRICE_PRESET_OPTIONS = (Object.keys(DOOR_PRICE_PRESET_MAP) as DoorPricePreset[]).map((value) => ({
  value,
  label: DOOR_PRICE_PRESET_MAP[value].label,
}));

/** Khóa cache React Query của bảng giá đang hiệu lực theo NCC (['supplier-price-active', supplierId]); làm mới sau kích hoạt / lưu trữ */
export const SUPPLIER_PRICE_ACTIVE_KEY = 'supplier-price-active';
