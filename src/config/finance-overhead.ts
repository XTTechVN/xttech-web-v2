import type { FinanceDictItem } from '@/config/finance';
import type {
  AccountingRegime,
  OverheadAdjustmentErrorCode,
  OverheadAllocationBasis,
  OverheadRuleErrorCode,
  ProjectStatus,
  OverheadWarningCode,
  OverheadWarningLevel,
} from '@/types';

// Nhãn tiếng Việt của các mã tiếng Anh do backend trả cho phần phân bổ chi phí sản xuất chung

export interface OverheadWarningMeta {
  /** Tiêu đề ngắn của cảnh báo */
  label: string;
  /** Giải thích cách hiểu / cách xử lý */
  description: string;
}

export const OVERHEAD_WARNING_MAP: Record<OverheadWarningCode, OverheadWarningMeta> = {
  NEGATIVE_OVERHEAD_IGNORED: {
    label: 'Có số dư chi phí chung âm đã được bỏ qua',
    description:
      'Chi phí chung có phát sinh âm trong kỳ. Hệ thống không tự giảm trừ vào pool; hãy kiểm tra chứng từ điều chỉnh liên quan.',
  },
  PROJECT_CONCENTRATION: {
    label: 'Một công trình nhận phần lớn chi phí chung',
    description:
      'Công trình này chiếm từ 80% cơ sở phân bổ. Hãy xem lại tiêu thức phân bổ có phản ánh đúng mức sử dụng nguồn lực hay không.',
  },
  POOL_EXCEEDS_DIRECT_COST: {
    label: 'Chi phí chung lớn hơn nhiều lần chi phí trực tiếp',
    description:
      'Pool chi phí chung vượt từ 2 lần cơ sở trực tiếp (621/622). Có thể thiếu chi phí trực tiếp hoặc chi phí chung bị ghi dồn vào kỳ này.',
  },
  PROJECT_STATUS_UNUSUAL: {
    label: 'Công trình có trạng thái bất thường',
    description:
      'Công trình đang nhận phân bổ có trạng thái khác thường so với kỳ phân bổ. Hãy xác nhận trước khi ghi sổ.',
  },
  UNASSIGNED_154_IN_TT133: {
    label: 'Có chi phí 154 chưa gắn công trình (TT133)',
    description:
      'Theo TT133, pool lấy từ TK 154 chung chưa gắn công trình. Hãy kiểm tra các dòng 154 này trước khi phân bổ.',
  },
  ALL_PROJECTS_EXCLUDED: {
    label: 'Toàn bộ chi phí chung sẽ chuyển vào giá vốn 632',
    description:
      'Đã loại hết công trình khỏi cơ sở phân bổ nên toàn bộ chi phí chung chưa phân bổ kết chuyển thẳng sang Nợ TK 632.',
  },
  CAPACITY_BASIS_ASSUMPTION: {
    label: 'Công suất bình thường đo bằng giá trị, không phải sản lượng',
    description:
      'Công suất bình thường đang đo bằng giá trị 621 + 622, khác với VAS 02 (đo theo sản lượng). Cần kế toán trưởng xác nhận cách đo.',
  },
  MANUAL_DRIVER_PENDING: {
    label: 'Nhóm dùng cơ sở nhập tay chưa có giá trị',
    description:
      'Nhập cơ sở tay cho từng công trình tham gia (lớn hơn 0, cùng một đơn vị) rồi bấm Áp dụng. Chưa chạy phân bổ được cho tới khi đủ.',
  },
};

export const OVERHEAD_WARNING_LEVEL_LABEL: Record<OverheadWarningLevel, string> = {
  info: 'Lưu ý',
  warning: 'Cảnh báo',
};

export const OVERHEAD_ADJUSTMENT_ERROR_MAP: Record<OverheadAdjustmentErrorCode, string> = {
  OVERHEAD_ADJUSTMENT_NOTE_REQUIRED:
    'Công trình bị loại hoặc nhập cơ sở tay phải có ghi chú từ 5 đến 500 ký tự.',
  OVERHEAD_ADJUSTMENT_DUPLICATE_PROJECT: 'Một công trình bị điều chỉnh nhiều lần. Hãy chỉ giữ một dòng cho mỗi công trình.',
  OVERHEAD_ADJUSTMENT_PROJECT_NOT_FOUND: 'Có công trình trong điều chỉnh không tồn tại hoặc không thuộc doanh nghiệp này.',
  OVERHEAD_MANUAL_DRIVER_INCOMPLETE:
    'Đã nhập cơ sở tay cho một công trình thì mọi công trình tham gia phân bổ đều phải có cơ sở tay lớn hơn 0.',
};

// =========================================================================
// TIÊU THỨC PHÂN BỔ (chuyển từ config/finance.ts, Đợt 3)
// =========================================================================
export const OVERHEAD_ALLOCATION_BASIS_MAP: Record<OverheadAllocationBasis, FinanceDictItem> = {
  direct_cost_621_622: {
    label: 'Theo tổng chi phí trực tiếp (621 + 622)',
    shortLabel: 'NVL + Nhân công (621+622)',
    variant: 'primary',
    badgeClass: 'bg-primary/10 text-primary border-primary/20',
  },
  material_621: {
    label: 'Theo chi phí nguyên vật liệu trực tiếp (TK 621)',
    shortLabel: 'NVL trực tiếp (621)',
    variant: 'info',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  labor_622: {
    label: 'Theo chi phí nhân công trực tiếp (TK 622)',
    shortLabel: 'Nhân công (622)',
    variant: 'warning',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  direct_cost_621_622_623: {
    label: 'Chi phí trực tiếp 621+622+623',
    shortLabel: 'Trực tiếp (621+622+623)',
    variant: 'primary',
    badgeClass: 'bg-primary/10 text-primary border-primary/20',
  },
  contract_value: {
    label: 'Giá trị hợp đồng',
    shortLabel: 'Giá trị hợp đồng',
    variant: 'success',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  project_revenue_511: {
    label: 'Doanh thu 511 của công trình',
    shortLabel: 'Doanh thu 511',
    variant: 'success',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  manual_driver: {
    label: 'Nhập tay (đơn vị tự chọn)',
    shortLabel: 'Nhập tay',
    variant: 'default',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
};

/** Ba tiêu thức mới (Đợt 3) mà TT133 không hỗ trợ (cơ sở TT133 lấy từ nhóm chi phí của TK 154) */
const TT133_UNSUPPORTED_BASES: ReadonlySet<OverheadAllocationBasis> = new Set([
  'direct_cost_621_622_623',
  'contract_value',
  'project_revenue_511',
]);

const ALL_BASES = Object.keys(OVERHEAD_ALLOCATION_BASIS_MAP) as OverheadAllocationBasis[];

/** Danh sách tiêu thức cho `Select`; TT133 ẩn các tiêu thức BE sẽ từ chối. Chưa biết chế độ thì hiện đủ */
export function getOverheadBasisOptions(
  regime: AccountingRegime | null | undefined,
): Array<{ value: OverheadAllocationBasis; label: string }> {
  return ALL_BASES.filter((b) => !(regime === 'tt133' && TT133_UNSUPPORTED_BASES.has(b))).map((b) => ({
    value: b,
    label: OVERHEAD_ALLOCATION_BASIS_MAP[b].label,
  }));
}

/** Nhóm TK 627x có thể gắn tiêu thức riêng */
export const OVERHEAD_RULE_ACCOUNTS: ReadonlyArray<{ code: string; label: string }> = [
  { code: '6271', label: 'Chi phí nhân viên phân xưởng' },
  { code: '6272', label: 'Chi phí vật liệu' },
  { code: '6273', label: 'Chi phí dụng cụ sản xuất' },
  { code: '6274', label: 'Chi phí khấu hao TSCĐ' },
  { code: '6277', label: 'Chi phí dịch vụ mua ngoài' },
  { code: '6278', label: 'Chi phí bằng tiền khác' },
];

/** Gợi ý điền sẵn (không tự lưu) */
export const OVERHEAD_RULE_SUGGESTIONS: Record<string, OverheadAllocationBasis> = {
  '6271': 'labor_622',
  '6272': 'material_621',
  '6273': 'direct_cost_621_622',
  '6274': 'direct_cost_621_622',
  '6277': 'direct_cost_621_622',
  '6278': 'direct_cost_621_622',
};

export const OVERHEAD_SUGGESTED_EXCLUDED_STATUSES: ProjectStatus[] = ['completed', 'cancelled'];

export const OVERHEAD_RULE_ERROR_MAP: Record<OverheadRuleErrorCode, string> = {
  OVERHEAD_RULE_ACCOUNT_INVALID: 'Quy tắc có tài khoản không phải TK 627x hoặc bị trùng nhóm tài khoản.',
  OVERHEAD_BASIS_NOT_SUPPORTED_TT133:
    'Chế độ TT133 chỉ hỗ trợ 3 tiêu thức cũ (621+622, 621, 622) và Nhập tay.',
  OVERHEAD_MANUAL_DRIVER_REQUIRED:
    'Có nhóm dùng tiêu thức Nhập tay nhưng chưa nhập cơ sở cho công trình tham gia. Hãy nhập cơ sở nhập tay (lớn hơn 0) cho mọi công trình tham gia rồi bấm Áp dụng.',
  ALLOCATION_BASIS_CHANGE_REASON_REQUIRED:
    'Năm này đã có phân bổ. Đổi tiêu thức, quy tắc hoặc trạng thái loại trừ cần lý do từ 5 ký tự.',
};
