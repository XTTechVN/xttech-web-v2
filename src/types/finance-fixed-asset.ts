// =========================================================================
// TÀI SẢN CỐ ĐỊNH (TSCĐ) VÀ KHẤU HAO TỰ TÍNH — khớp 1:1 Hợp đồng API
// `/api/v1/finance/fixed-assets` (implementation_plan_fixed_assets.md mục 5)
// Nhãn tiếng Việt của các mã nằm ở `@/config/finance-fixed-asset`
// =========================================================================
import type { AccountingRegime } from './finance';

export type FixedAssetGroup =
  | 'building'
  | 'machinery'
  | 'vehicle'
  | 'office_equipment'
  | 'other_tangible'
  | 'finance_lease'
  | 'land_use_right'
  | 'software'
  | 'other_intangible';

export type FixedAssetUsageGroup = 'production' | 'selling' | 'admin';
export type FixedAssetStatus = 'active' | 'disposed';
export type FixedAssetDepreciationState =
  | 'not_started'
  | 'depreciating'
  | 'fully_depreciated'
  | 'not_depreciable';
export type FixedAssetDepreciationMethod = 'straight_line' | 'declining_balance';
export type FixedAssetAcquisitionType = 'opening' | 'purchase';
export type FixedAssetRunStatus = 'posted' | 'voided';
export type FixedAssetScheduleRowState = 'posted' | 'planned';
export type FixedAssetReconcileKind = 'cost' | 'accumulated';

/** Cờ giao diện do backend tính (quyền + trạng thái), UI chỉ đọc */
export interface FixedAssetCan {
  update?: boolean;
  delete?: boolean;
  adjust?: boolean;
  dispose?: boolean;
  reverseDisposal?: boolean;
}

/** Chặn / cảnh báo nghiệp vụ trả về từ backend (`code` dịch qua `FIXED_ASSET_ISSUE_MAP`) */
export interface FixedAssetIssue {
  code: string;
  message: string;
}

export interface FixedAsset {
  _can?: FixedAssetCan;
  id: number;
  code: string;
  name: string;
  description: string | null;
  assetGroup: FixedAssetGroup;
  assetAccountCode: string | null;
  accumulatedAccountCode: string | null;
  usageGroup: FixedAssetUsageGroup;
  status: FixedAssetStatus;
  depreciationState: FixedAssetDepreciationState;
  acquisitionType: FixedAssetAcquisitionType;
  isDepreciable: boolean;
  acquisitionDate: string | null;
  inServiceDate: string;
  acquisitionVoucherId: number | null;
  acquisitionVoucherNo: string | null;
  supplierId: number | null;
  supplierName: string | null;
  serialNo: string | null;
  manufacturer: string | null;
  location: string | null;
  manufactureYear: number | null;
  originalCost: number;
  residualValue: number;
  usefulLifeMonths: number | null;
  depreciationMethod: FixedAssetDepreciationMethod;
  decliningCoefficient: number | null;
  depreciationStartDate: string;
  basisStartDate: string;
  basisBookValue: number;
  basisRemainingMonths: number;
  openingAccumulated: number;
  openingAsOf: string | null;
  accumulatedDepreciation: number;
  bookValue: number;
  /** Kỳ khấu hao đã ghi sổ gần nhất, dạng `YYYY-MM` */
  lastDepreciatedPeriod: string | null;
  nextMonthlyAmount: number | null;
  remainingMonths: number;
  departmentId: number | null;
  departmentName: string | null;
  projectId: number | null;
  projectCode: string | null;
  costItemId: number | null;
  costItemName: string | null;
  expenseAccountId: number | null;
  expenseAccountCode: string | null;
  taxCostLimit: number | null;
  disposedAt: string | null;
  disposalVoucherId: number | null;
  disposalVoucherNo: string | null;
  disposalProceeds: number | null;
  disposalGainLoss: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface FixedAssetQueryParams {
  search?: string;
  status?: FixedAssetStatus;
  assetGroup?: FixedAssetGroup;
  usageGroup?: FixedAssetUsageGroup;
  departmentId?: number;
  projectId?: number;
  depreciationState?: FixedAssetDepreciationState;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FixedAssetCreate {
  code?: string | null;
  name: string;
  description?: string | null;
  assetGroup: FixedAssetGroup;
  usageGroup: FixedAssetUsageGroup;
  acquisitionType: FixedAssetAcquisitionType;
  acquisitionDate?: string | null;
  inServiceDate: string;
  acquisitionVoucherId?: number | null;
  supplierId?: number | null;
  serialNo?: string | null;
  manufacturer?: string | null;
  location?: string | null;
  manufactureYear?: number | null;
  originalCost: number;
  residualValue?: number;
  isDepreciable?: boolean;
  usefulLifeMonths?: number | null;
  depreciationMethod: FixedAssetDepreciationMethod;
  depreciationStartDate: string;
  openingAccumulated?: number;
  openingAsOf?: string | null;
  openingRemainingMonths?: number | null;
  departmentId?: number | null;
  projectId?: number | null;
  costItemId?: number | null;
  expenseAccountId?: number | null;
  taxCostLimit?: number | null;
}

export type FixedAssetUpdate = Partial<FixedAssetCreate>;

/** Chỉ các trường tính toán của `FixedAssetCreate`, để xem lịch dự kiến khi chưa lưu */
export interface FixedAssetScheduleDraft {
  assetGroup: FixedAssetGroup;
  usageGroup: FixedAssetUsageGroup;
  acquisitionType: FixedAssetAcquisitionType;
  inServiceDate: string;
  originalCost: number;
  residualValue?: number;
  isDepreciable?: boolean;
  usefulLifeMonths?: number | null;
  depreciationMethod: FixedAssetDepreciationMethod;
  depreciationStartDate: string;
  openingAccumulated?: number;
  openingAsOf?: string | null;
  openingRemainingMonths?: number | null;
  taxCostLimit?: number | null;
  /**
   * Xem lịch sau điều chỉnh: truyền `assetId` + `effectiveYear` + `effectiveMonth` + các `new*`;
   * backend bỏ qua phần tính toán còn lại và tính từ tài sản thật (vẫn phải điền các trường bắt buộc ở trên).
   */
  assetId?: number | null;
  effectiveYear?: number | null;
  effectiveMonth?: number | null;
  newOriginalCost?: number | null;
  newResidualValue?: number | null;
  newRemainingMonths?: number | null;
}

export interface FixedAssetAdjustPayload {
  effectiveYear: number;
  effectiveMonth: number;
  newOriginalCost?: number | null;
  newResidualValue?: number | null;
  newRemainingMonths?: number | null;
  reason: string;
}

export interface FixedAssetDisposePayload {
  disposalDate: string;
  proceedsAmount: number;
  proceedsAccountId?: number | null;
  proceedsBankAccountId?: number | null;
  proceedsCustomerId?: number | null;
  description?: string | null;
  reason: string;
}

export interface FixedAssetDepreciationPeriodRequest {
  year: number;
  month: number;
}

export interface FixedAssetDepreciationExecutePayload extends FixedAssetDepreciationPeriodRequest {
  postingDate?: string | null;
  description?: string | null;
}

export interface FixedAssetReverseDisposalPayload {
  reason: string;
}

export interface FixedAssetRunVoidPayload {
  reason: string;
}

export interface FixedAssetSummaryGroupRow {
  assetGroup: FixedAssetGroup;
  assetCount: number;
  totalOriginalCost: number;
  totalAccumulated: number;
  totalBookValue: number;
}

export interface FixedAssetSummary {
  assetCount: number;
  activeCount: number;
  disposedCount: number;
  fullyDepreciatedCount: number;
  totalOriginalCost: number;
  totalAccumulated: number;
  totalBookValue: number;
  byGroup: FixedAssetSummaryGroupRow[];
}

export interface FixedAssetScheduleRow {
  fiscalYear: number;
  periodMonth: number;
  amount: number;
  deductibleAmount: number;
  nonDeductibleAmount: number;
  accumulatedAfter: number;
  bookValueAfter: number;
  state: FixedAssetScheduleRowState;
  voucherNo: string | null;
}

export interface FixedAssetSchedule {
  /** Null khi là lịch xem trước của tài sản chưa lưu */
  assetId: number | null;
  rows: FixedAssetScheduleRow[];
  warnings: FixedAssetIssue[];
}

export interface FixedAssetDepreciationLine {
  assetId: number;
  assetCode: string;
  assetName: string;
  assetGroup: FixedAssetGroup;
  usageGroup: FixedAssetUsageGroup;
  expenseAccountCode: string;
  accumulatedAccountCode: string;
  projectCode: string | null;
  departmentName: string | null;
  amount: number;
  deductibleAmount: number;
  nonDeductibleAmount: number;
  accumulatedAfter: number;
  bookValueAfter: number;
  proratedDays: number | null;
  isFinal: boolean;
}

export interface FixedAssetDepreciationSkipped {
  assetId: number;
  assetCode: string;
  code: string;
  message: string;
}

export interface FixedAssetDepreciationPreview {
  year: number;
  month: number;
  accountingRegime: AccountingRegime;
  postingDate: string;
  assetCount: number;
  totalAmount: number;
  totalDeductible: number;
  totalNonDeductible: number;
  lines: FixedAssetDepreciationLine[];
  skipped: FixedAssetDepreciationSkipped[];
  blockers: FixedAssetIssue[];
  warnings: FixedAssetIssue[];
  alreadyRunId: number | null;
  alreadyRunVoucherNo: string | null;
  /** Kỳ nhỏ nhất sau kỳ đã chạy gần nhất có tài sản cần trích, dạng `YYYY-MM` */
  nextDuePeriod: string | null;
  canExecute: boolean;
}

export interface FixedAssetDepreciationRun {
  id: number;
  fiscalYear: number;
  periodMonth: number;
  accountingRegime: AccountingRegime;
  status: FixedAssetRunStatus;
  voucherId: number | null;
  voucherNo: string | null;
  postingDate: string;
  assetCount: number;
  totalAmount: number;
  totalDeductible: number;
  totalNonDeductible: number;
  createdById: string | null;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FixedAssetDepreciationRunQueryParams {
  limit?: number;
  offset?: number;
}

export interface FixedAssetDisposalLine {
  debitAccountCode: string | null;
  creditAccountCode: string | null;
  amount: number;
  description: string;
}

export interface FixedAssetDisposalPreview {
  assetId: number;
  disposalDate: string;
  finalMonthDepreciation: number;
  accumulatedAtDisposal: number;
  bookValueAtDisposal: number;
  proceedsAmount: number;
  gainLoss: number;
  lines: FixedAssetDisposalLine[];
  blockers: FixedAssetIssue[];
  warnings: FixedAssetIssue[];
  canExecute: boolean;
}

// ----- Báo cáo -----

export interface FixedAssetRegisterQueryParams {
  asOfDate?: string;
  assetGroup?: FixedAssetGroup;
  departmentId?: number;
  includeDisposed?: boolean;
}

/** Dòng sổ TSCĐ: tập rút gọn của `FixedAsset` + số liệu tại ngày chốt */
export interface FixedAssetRegisterRow
  extends Pick<
      FixedAsset,
      'id' | 'code' | 'name' | 'assetGroup' | 'originalCost'
    >,
    Partial<
      Pick<
        FixedAsset,
        | 'usageGroup'
        | 'status'
        | 'inServiceDate'
        | 'usefulLifeMonths'
        | 'residualValue'
        | 'departmentName'
        | 'disposedAt'
      >
    > {
  depreciationMethod?: FixedAssetDepreciationMethod | null;
  accumulatedAsOf: number;
  bookValueAsOf: number;
}

export interface FixedAssetRegisterTotals {
  originalCost: number;
  accumulated: number;
  bookValue: number;
}

export interface FixedAssetRegisterReport {
  asOfDate: string;
  costIsCurrent: boolean;
  rows: FixedAssetRegisterRow[];
  totals: FixedAssetRegisterTotals;
  byGroup: FixedAssetSummaryGroupRow[];
}

export interface FixedAssetDepreciationReportQueryParams {
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
}

export interface FixedAssetDepreciationReportPeriod {
  year: number;
  month: number;
}

export interface FixedAssetDepreciationReportRow {
  assetId: number;
  assetCode: string;
  assetName: string;
  assetGroup: FixedAssetGroup;
  /** Cùng thứ tự với `periods` */
  amounts: number[];
  total: number;
}

export interface FixedAssetDepreciationReport {
  periods: FixedAssetDepreciationReportPeriod[];
  rows: FixedAssetDepreciationReportRow[];
  columnTotals: number[];
  grandTotal: number;
}

export interface FixedAssetReconciliationQueryParams {
  asOfDate?: string;
}

export interface FixedAssetReconciliationRow {
  accountCode: string;
  accountName: string;
  kind: FixedAssetReconcileKind;
  registerAmount: number;
  ledgerAmount: number;
  difference: number;
}

export interface FixedAssetOpeningSuggestion {
  accountCode: string;
  accountName: string;
  kind: FixedAssetReconcileKind;
  amount: number;
}

export interface FixedAssetReconciliation {
  asOfDate: string;
  costIsCurrent: boolean;
  rows: FixedAssetReconciliationRow[];
  hasDifference: boolean;
  openingSuggestion: FixedAssetOpeningSuggestion[];
}
