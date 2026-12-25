import type { FilterGroup } from '@/components-remake';
import { VOUCHER_STATUS_OPTIONS } from '@/config/finance';
import type {
  ClosingCheckLevel,
  ClosingCheckTarget,
  ClosingCitInfo,
  ClosingResultSummary,
  VoucherType,
} from '@/types';

export type GlSubTabKey =
  | 'journal'
  | 'fixed_asset_depreciation'
  | 'overhead_allocation'
  | 'inventory_reconciliation'
  | 'closing'
  | 'period_locks';

export interface GlSubTabMeta {
  value: GlSubTabKey;
  label: string;
}

export const GL_SUBTABS: GlSubTabMeta[] = [
  { value: 'journal', label: 'Chứng từ Tổng hợp (PKT) & Giá thành' },
  { value: 'fixed_asset_depreciation', label: 'Khấu hao TSCĐ (211 / 214)' },
  { value: 'overhead_allocation', label: 'Phân bổ chi phí chung (627 / 154)' },
  { value: 'inventory_reconciliation', label: 'Đối soát kho' },
  { value: 'closing', label: 'Kết chuyển cuối kỳ' },
  { value: 'period_locks', label: 'Khóa kỳ Kế toán' },
];

export const GL_VOUCHER_TYPE_FILTER_OPTIONS: Array<{ value: VoucherType; label: string }> = [
  { value: 'general_journal', label: 'Bút toán tổng hợp (PKT)' },
  { value: 'closing_entry', label: 'Bút toán kết chuyển cuối kỳ' },
  { value: 'opening_balance', label: 'Chứng từ số dư đầu kỳ' },
];

export const GL_TAX_DEDUCTIBLE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'true', label: 'Được trừ thuế' },
  { value: 'false', label: 'Không được trừ (B4)' },
];

export const GL_VOUCHER_FILTER_GROUPS: FilterGroup[] = [
  { key: 'voucherType', label: 'Loại CT', options: GL_VOUCHER_TYPE_FILTER_OPTIONS },
  { key: 'status', label: 'Trạng thái', options: VOUCHER_STATUS_OPTIONS },
  { key: 'deductible', label: 'Hợp lệ thuế', options: GL_TAX_DEDUCTIBLE_FILTER_OPTIONS },
];

/** Tên tab đích hiện trên nút "Đi tới" của danh sách kiểm tra */
export const CLOSING_CHECK_TARGET_LABEL: Record<ClosingCheckTarget, string> = {
  overhead_allocation: 'Phân bổ chi phí chung',
  fixed_asset_depreciation: 'Khấu hao TSCĐ',
  journal: 'Chứng từ tổng hợp',
  period_locks: 'Khóa kỳ kế toán',
  inventory_reconciliation: 'Đối soát kho',
};

export const CLOSING_CHECK_LEVEL_ORDER: Record<ClosingCheckLevel, number> = {
  blocker: 0,
  warning: 1,
  info: 2,
};

/** Bảng kết quả kinh doanh rút gọn (kiểu B02): `sign` -1 là khoản trừ, `strong` là dòng tổng */
export interface ClosingSummaryRowMeta {
  key: keyof ClosingResultSummary;
  label: string;
  code: string;
  sign?: -1;
  strong?: boolean;
}

export const CLOSING_SUMMARY_ROWS: ClosingSummaryRowMeta[] = [
  { key: 'grossRevenue', label: 'Doanh thu bán hàng và cung cấp dịch vụ', code: '01' },
  { key: 'revenueDeductions', label: 'Các khoản giảm trừ doanh thu', code: '02', sign: -1 },
  { key: 'netRevenue', label: 'Doanh thu thuần', code: '10', strong: true },
  { key: 'cogs', label: 'Giá vốn hàng bán', code: '11', sign: -1 },
  { key: 'grossProfit', label: 'Lợi nhuận gộp', code: '20', strong: true },
  { key: 'financialIncome', label: 'Doanh thu hoạt động tài chính', code: '21' },
  { key: 'financialExpense', label: 'Chi phí tài chính', code: '22', sign: -1 },
  { key: 'sellingExpense', label: 'Chi phí bán hàng', code: '25', sign: -1 },
  { key: 'adminExpense', label: 'Chi phí quản lý doanh nghiệp', code: '26', sign: -1 },
  { key: 'otherIncome', label: 'Thu nhập khác', code: '31' },
  { key: 'otherExpense', label: 'Chi phí khác', code: '32', sign: -1 },
  { key: 'profitBeforeTax', label: 'Lợi nhuận kế toán trước thuế', code: '50', strong: true },
  { key: 'citExpense', label: 'Chi phí thuế thu nhập doanh nghiệp', code: '51', sign: -1 },
  { key: 'netProfitAfterTax', label: 'Lợi nhuận sau thuế', code: '60', strong: true },
];

/** Lỗi 400 khi gửi số giá vốn / số thuế đã sửa: thông báo dễ hiểu cho kế toán */
export const CLOSING_INPUT_ERROR_MESSAGES: Record<string, string> = {
  COGS_EXCEEDS_WIP_BALANCE:
    'Số giá vốn nhập vượt số dư chi phí dở dang (154) của công trình. Bấm "Tính lại xem trước" để lấy số dư mới nhất rồi nhập lại.',
  COGS_PROJECT_INVALID:
    'Có công trình trong bảng giá vốn không còn hợp lệ (đã xóa hoặc không thuộc doanh nghiệp). Bấm "Theo gợi ý" để tải lại danh sách.',
  CIT_AMOUNT_INVALID:
    'Số thuế TNDN trích kỳ này không hợp lệ (phải là số tiền nguyên, không âm). Sửa lại ô "Số trích kỳ này" hoặc bấm "Theo gợi ý".',
  CLOSING_VOID_REASON_REQUIRED: 'Vui lòng nhập lý do hủy kết chuyển kỳ (tối thiểu 5 ký tự).',
  NEXT_YEAR_ROLLOVER_EXISTS:
    'Tháng đầu năm tài chính tiếp theo đã chuyển lợi nhuận 4212 → 4211; hãy hủy kỳ đó trước.',
  CLOSING_PERIOD_NOT_FOUND: 'Không tìm thấy chứng từ kết chuyển của kỳ này.',
};

/** Số chữ số tối đa của ô số thuế trích (dưới giới hạn số nguyên an toàn của JS) */
export const CIT_AMOUNT_MAX_DIGITS = 15;

/** Các số lũy kế từ đầu năm tài chính trên form trích thuế TNDN; `strong` là dòng nổi bật */
export interface ClosingCitMetricMeta {
  key: keyof Pick<
    ClosingCitInfo,
    'ytdProfitBeforeTax' | 'ytdNonDeductible' | 'ytdTaxableIncome' | 'ytdEstimatedCit' | 'ytdAccrued' | 'suggestedAmount'
  >;
  label: string;
  hint: string;
  strong?: boolean;
}

export const CLOSING_CIT_METRICS: ClosingCitMetricMeta[] = [
  { key: 'ytdProfitBeforeTax', label: 'Lợi nhuận trước thuế lũy kế', hint: 'Sau các bút toán kết chuyển kỳ này' },
  { key: 'ytdNonDeductible', label: 'Chi phí không được trừ lũy kế', hint: 'Cộng vào thu nhập chịu thuế (B4)' },
  { key: 'ytdTaxableIncome', label: 'Thu nhập chịu thuế lũy kế', hint: '= Lợi nhuận trước thuế + chi phí không được trừ' },
  { key: 'ytdEstimatedCit', label: 'Thuế TNDN ước tính lũy kế', hint: 'Thuế suất × thu nhập chịu thuế dương' },
  { key: 'ytdAccrued', label: 'Đã trích từ đầu năm', hint: 'Thuế TNDN đã trích các kỳ trước trong năm' },
  { key: 'suggestedAmount', label: 'Số gợi ý trích kỳ này', hint: 'Ước tính lũy kế trừ số đã trích', strong: true },
];

/** Độ trễ trước khi gửi xem trước theo số đã sửa (ms) */
export const CLOSING_PREVIEW_DEBOUNCE_MS = 400;

export const MONTH_LABELS: Array<{ month: number; name: string }> = [
  { month: 1, name: 'Tháng 01' },
  { month: 2, name: 'Tháng 02' },
  { month: 3, name: 'Tháng 03' },
  { month: 4, name: 'Tháng 04' },
  { month: 5, name: 'Tháng 05' },
  { month: 6, name: 'Tháng 06' },
  { month: 7, name: 'Tháng 07' },
  { month: 8, name: 'Tháng 08' },
  { month: 9, name: 'Tháng 09' },
  { month: 10, name: 'Tháng 10' },
  { month: 11, name: 'Tháng 11' },
  { month: 12, name: 'Tháng 12' },
];
