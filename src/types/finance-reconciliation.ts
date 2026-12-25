// --- Đối soát kho với sổ cái ---
import type { BaseResponseWithPagination } from '@/components';
import type { ReceiptReason } from './warehouse';

export type ReconciliationRowKind = 'item' | 'unlinked' | 'opening';

export type ReconciliationCause =
  | 'receipt_not_posted'
  | 'period_mismatch'
  | 'zero_price_receipt'
  | 'posted_other_account'
  | 'amount_mismatch'
  | 'card_value_difference'
  | 'manual_voucher'
  | 'opening_balance';

export type ReconciliationCauseGroup = 'temporary' | 'action_required';

export interface InventoryReconciliationParams {
  year: number;
  month: number;
  search?: string;
  cause?: ReconciliationCause;
  /** Mặc định true */
  onlyDifference?: boolean;
  limit?: number;
  offset?: number;
}

/** Một nguyên nhân có thể có hai mục, mỗi nhóm một mục */
export interface ReconciliationCauseAmount {
  cause: ReconciliationCause;
  group: ReconciliationCauseGroup;
  amount: number;
  documentCount: number;
}

export interface ReconciliationRow {
  kind: ReconciliationRowKind;
  warehouseItemId: number | null;
  itemCode: string | null;
  itemName: string | null;
  unit: string | null;
  /** null khi `kind` khác 'item' */
  closingQuantity: number | null;
  cardValue: number;
  ledgerValue: number;
  /** ledgerValue − cardValue */
  difference: number;
  causes: ReconciliationCauseAmount[];
}

export interface LateReceipt {
  receiptId: number;
  receiptCode: string;
  receiptType: 'import' | 'export';
  receiptReason: ReceiptReason;
  supplierName: string | null;
  supplierHasInTransitInvoice: boolean;
  receivedDate: string | null;
  createdAt: string;
  approvedAt: string | null;
  totalAmount: number;
}

export interface InventoryReconciliationSummary {
  asOfDate: string;
  accounts: { accountCode: string; accountName: string; balance: number }[];
  cardValue: number;
  ledgerValue: number;
  difference: number;
  /** Toàn kỳ, chỉ dòng có lệch khác 0 */
  absoluteDifference: number;
  differenceCount: number;
  causes: ReconciliationCauseAmount[];
  unpricedOpeningCount: number;
  lateReceiptCount: number;
  lateImportAmount: number;
  lateExportAmount: number;
  /** Tối đa 50 phiếu */
  lateReceipts: LateReceipt[];
  isFiscalYearEnd: boolean;
}

export interface InventoryReconciliationResponse {
  meta: BaseResponseWithPagination<ReconciliationRow>['meta'];
  summary: InventoryReconciliationSummary;
  items: ReconciliationRow[];
}

export interface ReconciliationDocumentParams {
  year: number;
  month: number;
  kind: ReconciliationRowKind;
  /** Bắt buộc khi `kind` = 'item' */
  warehouseItemId?: number;
  limit?: number;
  offset?: number;
}

export interface ReconciliationDocument {
  cause: ReconciliationCause;
  group: ReconciliationCauseGroup;
  receiptId: number | null;
  receiptCode: string | null;
  receiptReason: ReceiptReason | null;
  approvedDate: string | null;
  voucherId: number | null;
  voucherNo: string | null;
  voucherStatus: 'draft' | 'posted' | null;
  postingDate: string | null;
  /** null khi không có phiếu kho */
  receiptAmount: number | null;
  cardValue: number;
  ledgerValue: number;
  /** Phần lệch thuộc `cause` này */
  difference: number;
}
