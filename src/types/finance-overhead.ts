// =========================================================================
// PHÂN BỔ CHI PHÍ SẢN XUẤT CHUNG (627x -> 154) — phần giải trình & cảnh báo (Đợt 1)
// Khớp 1:1 Hợp đồng API `/api/v1/finance/closing/overhead-allocation`
// (implementation_plan_overhead_allocation.md). Nhãn tiếng Việt nằm ở `@/config/finance-overhead`
// =========================================================================

/** Mã cảnh báo do backend trả (tiếng Anh). `ALL_PROJECTS_EXCLUDED` và `CAPACITY_BASIS_ASSUMPTION` dùng ở đợt sau */
export type OverheadWarningCode =
  | 'NEGATIVE_OVERHEAD_IGNORED'
  | 'PROJECT_CONCENTRATION'
  | 'POOL_EXCEEDS_DIRECT_COST'
  | 'PROJECT_STATUS_UNUSUAL'
  | 'UNASSIGNED_154_IN_TT133'
  | 'ALL_PROJECTS_EXCLUDED'
  | 'CAPACITY_BASIS_ASSUMPTION'
  | 'MANUAL_DRIVER_PENDING';

export type OverheadWarningLevel = 'info' | 'warning';

/** Một dòng pool chi phí chung gom theo (tài khoản, được trừ / không được trừ) */
export interface OverheadPoolAccountLine {
  accountId: number;
  accountCode: string;
  accountName: string;
  isTaxDeductible: boolean;
  grossAmount: number;
  alreadyAllocated: number;
  remaining: number;
}

export interface OverheadWarning {
  code: OverheadWarningCode;
  level: OverheadWarningLevel;
  /** Chỉ là dự phòng; giao diện ưu tiên nhãn theo `code` */
  message: string;
  projectId?: number | null;
  amount?: number | null;
}

/** Một dòng sổ cái cấu thành pool (chứng từ nguồn) */
export interface OverheadSourceLine {
  voucherId: number | null;
  voucherNo: string | null;
  postingDate: string;
  accountCode: string;
  amount: number;
  isTaxDeductible: boolean;
  description?: string | null;
}

export interface OverheadSourceQueryParams {
  year: number;
  month: number;
  offset?: number;
  limit?: number;
}

/** Điều chỉnh tay một công trình khi xem trước / chạy phân bổ (Đợt 2) */
export interface OverheadProjectAdjustment {
  projectId: number;
  included: boolean;
  /** Số đo tự chọn (giờ công, m², đồng...), KHÔNG phải số tiền sổ cái */
  manualDriverValue?: number | null;
  note?: string | null;
}

export interface OverheadAllocationPreviewPayload {
  year: number;
  month: number;
  projectAdjustments?: OverheadProjectAdjustment[] | null;
}

/** Mã lỗi 400 mới của điều chỉnh tay */
export type OverheadAdjustmentErrorCode =
  | 'OVERHEAD_ADJUSTMENT_NOTE_REQUIRED'
  | 'OVERHEAD_ADJUSTMENT_DUPLICATE_PROJECT'
  | 'OVERHEAD_ADJUSTMENT_PROJECT_NOT_FOUND'
  | 'OVERHEAD_MANUAL_DRIVER_INCOMPLETE';

/** Tiêu thức phân bổ chi phí chung. Bốn giá trị cuối là của Đợt 3; TT133 chỉ nhận 3 tiêu thức cũ và `manual_driver` */
export type OverheadAllocationBasis =
  | 'direct_cost_621_622'
  | 'material_621'
  | 'labor_622'
  | 'direct_cost_621_622_623'
  | 'contract_value'
  | 'project_revenue_511'
  | 'manual_driver';

/** Quy tắc tiêu thức theo nhóm tài khoản 627x của một năm tài chính */
export interface OverheadRule {
  accountCode: string;
  basis: OverheadAllocationBasis;
}

/** Mã lỗi 400 của quy tắc tiêu thức (cấu hình năm và chạy phân bổ) */
export type OverheadRuleErrorCode =
  | 'OVERHEAD_RULE_ACCOUNT_INVALID'
  | 'OVERHEAD_BASIS_NOT_SUPPORTED_TT133'
  | 'OVERHEAD_MANUAL_DRIVER_REQUIRED'
  | 'ALLOCATION_BASIS_CHANGE_REASON_REQUIRED';
