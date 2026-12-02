import type { TaxInvoiceDirection, TaxInvoiceStatus, VatRate, VoucherStatus, VoucherType } from './finance';

// =========================================================================
// Xuất / nhập Excel và xóa hàng loạt cho hóa đơn GTGT + phiếu thu chi
// Khớp 1:1 với hợp đồng API (implementation_plan_finance_excel_bulk.md mục 5)
// =========================================================================

/** Nhóm phiếu cho xuất/nhập Excel */
export type FinanceVoucherGroup = 'all' | 'cash' | 'bank' | 'journal';

export type ImportIssueSeverity = 'error' | 'warning';

export interface ImportIssue {
  field: string | null;
  code: string;
  message: string;
  severity: ImportIssueSeverity;
}

/** null = dòng trùng chưa chọn cách xử lý */
export type ImportResolution = 'create' | 'overwrite' | 'update_status' | null;

export type ImportOutcome = 'created' | 'overwritten' | 'status_updated' | 'failed';

export interface ImportDuplicate {
  existingId: number;
  existingLabel: string;
  existingStatus: string;
  /** Chỉ hóa đơn: số phiếu đang gắn */
  existingVoucherNo: string | null;
  canOverwrite: boolean;
  blockedCode: string | null;
  blockedMessage: string | null;
  /** Chỉ hóa đơn */
  canUpdateStatus: boolean;
}

export interface FinanceImportResult {
  rowKeys: string[];
  label: string;
  outcome: ImportOutcome;
  id: number | null;
  code: string | null;
  message: string | null;
  /** Phiếu: số đã cấp khi duyệt */
  voucherNo?: string | null;
}

/** Phần chung của mọi dòng nhập (response) */
export interface ImportRowBase {
  rowKey: string;
  sourceRow: number | null;
  resolution: ImportResolution;
  issues: ImportIssue[];
  duplicate: ImportDuplicate | null;
}

// ---------- Hóa đơn ----------
export interface TaxInvoiceImportItem {
  lineNo: number;
  itemName: string;
  unit: string | null;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
  vatRate: string | null;
}

/** Dòng gửi lên (validate, commit): bỏ issues và duplicate */
export interface TaxInvoiceImportInputRow {
  rowKey: string;
  sourceRow: number | null;
  direction: TaxInvoiceDirection;
  invoiceTemplateCode: string | null;
  partnerAddress: string | null;
  vatReturnIndicator: string | null;
  note: string | null;
  gdtStatusText: string | null;
  invoiceSeries: string;
  invoiceNumber: string;
  partnerTaxCode: string;
  partnerName: string;
  invoiceDate: string | null;
  taxableAmount: number;
  vatAmount: number;
  totalAmount: number;
  vatRate: VatRate;
  isTaxDeductible: boolean;
  status: TaxInvoiceStatus;
  taxPeriodMonth: number | null;
  taxPeriodYear: number | null;
  items: TaxInvoiceImportItem[];
  resolution: ImportResolution;
}

export interface TaxInvoiceImportRow extends TaxInvoiceImportInputRow, ImportRowBase {}

export interface TaxInvoiceImportSummary {
  okCount: number;
  errorCount: number;
  duplicateCount: number;
}

export type TaxInvoiceImportFormat = 'system' | 'gdt';

export interface TaxInvoiceImportPreviewResponse {
  format: TaxInvoiceImportFormat;
  direction: TaxInvoiceDirection | null;
  fileName: string;
  totalRows: number;
  skippedExampleRows: number;
  summary: TaxInvoiceImportSummary;
  rows: TaxInvoiceImportRow[];
}

export interface TaxInvoiceImportValidateResponse {
  summary: TaxInvoiceImportSummary;
  rows: TaxInvoiceImportRow[];
}

export interface TaxInvoiceImportCommitResponse {
  createdCount: number;
  overwrittenCount: number;
  statusUpdatedCount: number;
  failedCount: number;
  results: FinanceImportResult[];
}

// ---------- Phiếu ----------
export interface VoucherImportInputRow {
  rowKey: string;
  sourceRow: number | null;
  /** Để trống: server tự cấp số khi duyệt */
  voucherNo: string;
  /** Khóa gom các dòng cùng một phiếu khi chưa có số (FE sinh cho phiếu thêm tay, server trả cho dòng từ Excel) */
  groupKey: string | null;
  voucherType: VoucherType;
  voucherDate: string | null;
  postingDate: string | null;
  description: string;
  contactName: string | null;
  contactAddress: string | null;
  partnerTaxCode: string | null;
  bankAccountNumber: string | null;
  hasValidInvoice: boolean;
  lineDescription: string;
  debitAccountCode: string;
  creditAccountCode: string;
  amount: number;
  projectCode: string | null;
  costItemCode: string | null;
  resolution: ImportResolution;
}

export interface VoucherImportRow extends VoucherImportInputRow, ImportRowBase {}

export interface VoucherImportSummary {
  okVoucherCount: number;
  errorVoucherCount: number;
  duplicateVoucherCount: number;
}

export interface VoucherImportPreviewResponse {
  voucherGroup: FinanceVoucherGroup;
  fileName: string;
  totalLines: number;
  voucherCount: number;
  skippedExampleRows: number;
  summary: VoucherImportSummary;
  rows: VoucherImportRow[];
}

export interface VoucherImportValidateResponse {
  summary: VoucherImportSummary;
  rows: VoucherImportRow[];
}

/** Số phiếu vừa tạo hoặc ghi đè theo từng loại phiếu */
export interface VoucherImportTypeCount {
  voucherType: VoucherType;
  count: number;
}

export interface VoucherImportCommitResponse {
  createdCount: number;
  overwrittenCount: number;
  failedCount: number;
  results: FinanceImportResult[];
  typeCounts: VoucherImportTypeCount[];
}

/** Hình chung của phản hồi commit cho cả hai loại */
export interface FinanceImportCommitResponse {
  createdCount: number;
  overwrittenCount: number;
  statusUpdatedCount?: number;
  failedCount: number;
  results: FinanceImportResult[];
  typeCounts?: VoucherImportTypeCount[];
}

// ---------- Xuất ----------
export interface TaxInvoiceExportParams {
  fromDate: string;
  toDate: string;
  direction?: TaxInvoiceDirection;
  status?: TaxInvoiceStatus;
}

export interface VoucherExportParams {
  voucherGroup: FinanceVoucherGroup;
  fromDate: string;
  toDate: string;
  voucherType?: VoucherType;
  status?: VoucherStatus;
}

// ---------- Xóa hàng loạt ----------
export interface BulkDeleteFinanceDeleted {
  id: number;
  label: string;
}

export interface BulkDeleteFinanceSkipped {
  id: number;
  label: string | null;
  code: string;
  message: string;
}

export interface BulkDeleteFinanceResponse {
  requestedCount: number;
  deletedCount: number;
  skippedCount: number;
  deleted: BulkDeleteFinanceDeleted[];
  skipped: BulkDeleteFinanceSkipped[];
}
