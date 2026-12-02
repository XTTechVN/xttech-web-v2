import type { FilterGroup, TagTone } from '@/components-remake';
import type {
  AccountingRegime,
  FixedAssetAcquisitionType,
  FixedAssetDepreciationMethod,
  FixedAssetDepreciationState,
  FixedAssetGroup,
  FixedAssetReconcileKind,
  FixedAssetRunStatus,
  FixedAssetStatus,
  FixedAssetUsageGroup,
} from '@/types';

// Nhãn tiếng Việt của các mã tiếng Anh do backend trả cho phân hệ Tài sản cố định (TSCĐ)

export interface FixedAssetGroupMeta {
  label: string;
  /** TK nguyên giá (211x / 212 / 213x) */
  assetAccount: string;
  /** TK hao mòn (2141 / 2142 / 2143) */
  accumulatedAccount: string;
  /** Chỉ có ở chế độ này (TK 212 / 2142 chỉ có trong TT99) */
  regimeOnly?: AccountingRegime;
}

export const FIXED_ASSET_GROUP_MAP: Record<FixedAssetGroup, FixedAssetGroupMeta> = {
  building: { label: 'Nhà cửa, vật kiến trúc', assetAccount: '2111', accumulatedAccount: '2141' },
  machinery: { label: 'Máy móc, thiết bị', assetAccount: '2112', accumulatedAccount: '2141' },
  vehicle: { label: 'Phương tiện vận tải', assetAccount: '2113', accumulatedAccount: '2141' },
  office_equipment: { label: 'Thiết bị, dụng cụ quản lý', assetAccount: '2114', accumulatedAccount: '2141' },
  other_tangible: { label: 'TSCĐ hữu hình khác', assetAccount: '2118', accumulatedAccount: '2141' },
  finance_lease: {
    label: 'TSCĐ thuê tài chính',
    assetAccount: '212',
    accumulatedAccount: '2142',
    regimeOnly: 'tt99',
  },
  land_use_right: { label: 'Quyền sử dụng đất', assetAccount: '2131', accumulatedAccount: '2143' },
  software: { label: 'Phần mềm máy tính', assetAccount: '2135', accumulatedAccount: '2143' },
  other_intangible: { label: 'TSCĐ vô hình khác', assetAccount: '2138', accumulatedAccount: '2143' },
};

const GROUP_ORDER: FixedAssetGroup[] = [
  'building',
  'machinery',
  'vehicle',
  'office_equipment',
  'other_tangible',
  'finance_lease',
  'land_use_right',
  'software',
  'other_intangible',
];

/** Nhóm TSCĐ chọn được theo chế độ kế toán (nhóm thuê tài chính chỉ có ở TT99) */
export function getFixedAssetGroupOptions(
  regime?: AccountingRegime,
): Array<{ value: FixedAssetGroup; label: string; hint: string }> {
  return GROUP_ORDER.filter((code) => {
    const only = FIXED_ASSET_GROUP_MAP[code].regimeOnly;
    return !only || !regime || only === regime;
  }).map((code) => {
    const meta = FIXED_ASSET_GROUP_MAP[code];
    return {
      value: code,
      label: meta.label,
      hint: `TK ${meta.assetAccount} / hao mòn ${meta.accumulatedAccount}`,
    };
  });
}

export const FIXED_ASSET_GROUP_OPTIONS = getFixedAssetGroupOptions();

export const FIXED_ASSET_USAGE_GROUP_MAP: Record<
  FixedAssetUsageGroup,
  { label: string; hint: string }
> = {
  production: { label: 'Sản xuất', hint: 'Chi phí vào TK 627 (TT99) hoặc TK 154 (TT133)' },
  selling: { label: 'Bán hàng', hint: 'Chi phí vào TK 6414 (TT99) hoặc TK 6421 (TT133)' },
  admin: { label: 'Quản lý doanh nghiệp', hint: 'Chi phí vào TK 6424 (TT99) hoặc TK 6422 (TT133)' },
};

export const FIXED_ASSET_USAGE_GROUP_OPTIONS = (
  Object.keys(FIXED_ASSET_USAGE_GROUP_MAP) as FixedAssetUsageGroup[]
).map((value) => ({
  value,
  label: FIXED_ASSET_USAGE_GROUP_MAP[value].label,
  hint: FIXED_ASSET_USAGE_GROUP_MAP[value].hint,
}));

export const FIXED_ASSET_STATUS_MAP: Record<FixedAssetStatus, { label: string; tone: TagTone }> = {
  active: { label: 'Đang sử dụng', tone: 'green' },
  disposed: { label: 'Đã thanh lý', tone: 'slate' },
};

export const FIXED_ASSET_DEPRECIATION_STATE_MAP: Record<
  FixedAssetDepreciationState,
  { label: string; tone: TagTone }
> = {
  not_started: { label: 'Chưa bắt đầu khấu hao', tone: 'slate' },
  depreciating: { label: 'Đang khấu hao', tone: 'teal' },
  fully_depreciated: { label: 'Đã hết khấu hao', tone: 'amber' },
  not_depreciable: { label: 'Không khấu hao', tone: 'violet' },
};

export const FIXED_ASSET_METHOD_MAP: Record<
  FixedAssetDepreciationMethod,
  { label: string; description: string }
> = {
  straight_line: {
    label: 'Đường thẳng',
    description: 'Mức khấu hao mỗi tháng bằng nhau trong suốt thời gian sử dụng',
  },
  declining_balance: {
    label: 'Số dư giảm dần có điều chỉnh',
    description:
      'Khấu hao nhanh ở những năm đầu (TT45/2013); chỉ dùng cho máy móc, thiết bị đầu tư mới; thời gian sử dụng từ 24 tháng',
  },
};

export const FIXED_ASSET_METHOD_OPTIONS = (
  Object.keys(FIXED_ASSET_METHOD_MAP) as FixedAssetDepreciationMethod[]
).map((value) => ({
  value,
  label: FIXED_ASSET_METHOD_MAP[value].label,
  hint: FIXED_ASSET_METHOD_MAP[value].description,
}));

export const FIXED_ASSET_ACQUISITION_MAP: Record<
  FixedAssetAcquisitionType,
  { label: string; description: string }
> = {
  purchase: { label: 'Mua mới trong kỳ', description: 'Bắt đầu khấu hao từ ngày bắt đầu trích' },
  opening: {
    label: 'Tài sản có sẵn (có từ trước)',
    description: 'Nhập kèm hao mòn lũy kế tại ngày chốt số liệu',
  },
};

export const FIXED_ASSET_ACQUISITION_OPTIONS = (
  Object.keys(FIXED_ASSET_ACQUISITION_MAP) as FixedAssetAcquisitionType[]
).map((value) => ({
  value,
  label: FIXED_ASSET_ACQUISITION_MAP[value].label,
  hint: FIXED_ASSET_ACQUISITION_MAP[value].description,
}));

export const FIXED_ASSET_RUN_STATUS_MAP: Record<FixedAssetRunStatus, { label: string; tone: TagTone }> = {
  posted: { label: 'Đã ghi sổ', tone: 'green' },
  voided: { label: 'Đã hủy', tone: 'slate' },
};

export const FIXED_ASSET_RECONCILE_KIND_MAP: Record<FixedAssetReconcileKind, string> = {
  cost: 'Nguyên giá',
  accumulated: 'Hao mòn lũy kế',
};

/** Mã chặn / cảnh báo của backend; mã lạ hiện nguyên thông điệp của backend */
export const FIXED_ASSET_ISSUE_MAP: Record<string, string> = {
  INVALID_PERIOD: 'Kỳ không hợp lệ.',
  PERIOD_LOCKED: 'Kỳ kế toán đã khóa. Mở khóa kỳ trước khi thực hiện.',
  PERIOD_TAX_FILED_LOCKED: 'Kỳ đã nộp tờ khai thuế và bị khóa cứng.',
  PERIOD_IN_FUTURE: 'Không chạy khấu hao cho kỳ trong tương lai.',
  PERIOD_OUT_OF_SEQUENCE: 'Sai thứ tự kỳ: phải chạy các tháng còn thiếu có tài sản cần khấu hao trước.',
  NO_DEPRECIABLE_ASSETS: 'Kỳ này không có tài sản nào cần trích khấu hao.',
  INVALID_OPENING_ACCUMULATED: 'Hao mòn lũy kế vượt phần được khấu hao (nguyên giá trừ giá trị thanh lý).',
  INVALID_ASSET_VALUES: 'Giá trị tài sản không hợp lệ.',
  INVALID_PROCEEDS_ACCOUNT: 'Tài khoản thu tiền thanh lý không hợp lệ (chỉ nhận TK 111, 112, 131, 138).',
  DEPRECIATION_NOT_UP_TO_DATE: 'Tài sản chưa được khấu hao đến tháng thanh lý. Hãy chạy khấu hao các kỳ còn thiếu trước.',
  DISPOSAL_AFTER_DEPRECIATION_RUN: 'Đã có kỳ khấu hao từ tháng thanh lý trở đi. Hủy kỳ khấu hao đó trước khi thanh lý.',
  ADJUSTMENT_PERIOD_ALREADY_DEPRECIATED: 'Kỳ hiệu lực của điều chỉnh phải đúng kỳ khấu hao kế tiếp của tài sản. Tải lại dữ liệu rồi thử lại.',
  ASSET_START_BEFORE_LAST_RUN: 'Ngày bắt đầu khấu hao nằm trong kỳ đã chạy. Hủy kỳ khấu hao đó rồi chạy lại.',
  CLOSING_ACCOUNT_NOT_FOUND: 'Thiếu tài khoản hạch toán theo chế độ kế toán hiện hành (kiểm tra cây tài khoản).',
  FIXED_ASSET_VOUCHER_SYSTEM_GENERATED: 'Chứng từ do hệ thống sinh, hãy dùng chức năng khấu hao / thanh lý TSCĐ.',
  OVERHEAD_ALLOCATION_ALREADY_RUN: 'Kỳ này đã phân bổ chi phí chung. Bỏ ghi sổ chứng từ phân bổ trước.',
  LATER_ENTRIES_EXIST:
    'Đã có khấu hao hoặc thanh lý ở các kỳ sau (kể cả tháng thanh lý trở đi). Hủy các kỳ đó trước ở Tổng hợp & khóa sổ, mục Khấu hao TSCĐ.',
  NO_PERMISSION: 'Bạn chưa đủ quyền thực hiện thao tác này.',
  FIXED_ASSET_NOT_FOUND: 'Không tìm thấy tài sản cố định.',
  ACCOUNT_NOT_FOUND: 'Tài khoản kế toán không tồn tại.',
  BANK_ACCOUNT_NOT_FOUND: 'Tài khoản ngân hàng không tồn tại.',
  COST_ITEM_NOT_FOUND: 'Khoản mục chi phí không tồn tại.',
  CUSTOMER_NOT_FOUND: 'Khách hàng không tồn tại.',
  SUPPLIER_NOT_FOUND: 'Nhà cung cấp không tồn tại.',
  PROJECT_NOT_FOUND: 'Công trình không tồn tại.',
  DEPARTMENT_NOT_FOUND: 'Phòng ban không tồn tại.',
  VOUCHER_NOT_FOUND: 'Chứng từ không tồn tại.',
  DEPRECIATION_RUN_NOT_FOUND: 'Không tìm thấy kỳ khấu hao.',
  DUPLICATE_ASSET_CODE: 'Mã tài sản đã tồn tại.',
  DEPRECIATION_ALREADY_RUN: 'Kỳ này đã chạy khấu hao.',
  ASSET_HAS_DEPRECIATION: 'Tài sản đã có khấu hao ghi sổ: dùng chức năng Điều chỉnh để đổi nguyên giá hoặc thời gian sử dụng.',
  ASSET_ALREADY_DISPOSED: 'Tài sản đã thanh lý.',
  ASSET_NOT_DISPOSED: 'Tài sản chưa thanh lý.',
};

/** Mã lỗi luôn hiện nhãn của FE thay vì thông điệp chung của backend, vì cần chỉ rõ việc phải làm */
export const FIXED_ASSET_ERROR_PREFER_MAP: ReadonlySet<string> = new Set(['LATER_ENTRIES_EXIST']);

/** Trần chi phí khấu hao xe ô tô từ 9 chỗ trở xuống (gợi ý điền sẵn, sửa được; xem rủi ro pháp lý R1) */
export const CAR_COST_CAP_DEFAULT = 1_600_000_000;

/**
 * Hệ số số dư giảm dần theo thời gian sử dụng (tháng), 3 mức theo TT45/2013.
 * Chỉ để HIỂN THỊ gợi ý; hệ số thật do backend chốt. Kế toán trưởng cần đối chiếu văn bản gốc.
 */
export const DECLINING_COEFFICIENT_TIERS: Array<{ maxMonths: number; coefficient: number }> = [
  { maxMonths: 48, coefficient: 1.5 },
  { maxMonths: 72, coefficient: 2 },
  { maxMonths: Number.POSITIVE_INFINITY, coefficient: 2.5 },
];

/** Số dư giảm dần chỉ áp dụng khi thời gian sử dụng từ mức này (tháng) */
export const DECLINING_MIN_LIFE_MONTHS = 24;

/** Số kỳ hiển thị tối đa của bảng tính khấu hao (backend giới hạn 24 tháng) */
export const FIXED_ASSET_REPORT_MAX_MONTHS = 24;

export const FIXED_ASSET_LIST_FILTER_GROUPS: FilterGroup[] = [
  {
    key: 'assetGroup',
    label: 'Nhóm tài sản',
    options: FIXED_ASSET_GROUP_OPTIONS.map(({ value, label }) => ({ value, label })),
  },
  {
    key: 'usageGroup',
    label: 'Bộ phận sử dụng',
    side: false,
    options: FIXED_ASSET_USAGE_GROUP_OPTIONS.map(({ value, label }) => ({ value, label })),
  },
  {
    key: 'status',
    label: 'Trạng thái',
    side: false,
    options: (Object.keys(FIXED_ASSET_STATUS_MAP) as FixedAssetStatus[]).map((value) => ({
      value,
      label: FIXED_ASSET_STATUS_MAP[value].label,
    })),
  },
  {
    key: 'depreciationState',
    label: 'Tình trạng khấu hao',
    options: (Object.keys(FIXED_ASSET_DEPRECIATION_STATE_MAP) as FixedAssetDepreciationState[]).map(
      (value) => ({ value, label: FIXED_ASSET_DEPRECIATION_STATE_MAP[value].label }),
    ),
  },
];
