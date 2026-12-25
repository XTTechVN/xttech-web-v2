// --- Hóa đơn đầu vào điều chỉnh giá, thuế ---
import type { SettlementEntry, SettlementIssue } from './finance-settlement';

export type AdjustmentReason = 'price_tax' | 'discount' | 'missing_goods' | 'info_only' | 'returned_goods';
export type PurchaseAdjustmentStatus = 'draft' | 'posted' | 'voided';

export interface PurchaseAdjustmentLineInput {
  /** Dòng của hóa đơn gốc */
  lineId: number;
  amount: number;
  vatAmount: number;
}

export interface PurchaseAdjustmentInput {
  /** Hóa đơn điều chỉnh */
  taxInvoiceId: number;
  lines: PurchaseAdjustmentLineInput[];
  note: string | null;
}

export interface PurchaseAdjustmentPreview {
  postingDate: string | null;
  vatPostingDate: string | null;
  stockVariance: number;
  consumedVariance: number;
  vatAmount: number;
  payableDelta: number;
  entries: SettlementEntry[];
  blockers: SettlementIssue[];
  warnings: SettlementIssue[];
  previewToken: string;
}

export interface PurchaseAdjustment {
  id: number;
  taxInvoiceId: number;
  originalInvoiceId: number;
  invoiceSeries: string;
  invoiceNumber: string;
  invoiceDate: string;
  status: PurchaseAdjustmentStatus;
  reason: AdjustmentReason | null;
  amount: number;
  vatAmount: number;
  stockVariance: number;
  consumedVariance: number;
  invoiceVoucherId: number | null;
  goodsVoucherId: number | null;
  reversalVoucherId: number | null;
  invoiceVoucherNo: string | null;
  goodsVoucherNo: string | null;
  reversalVoucherNo: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
  updatedByName: string | null;
  updatedAt: string;
  postedByName: string | null;
  postedAt: string | null;
  voidedByName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  _can?: { update?: boolean; delete?: boolean; post?: boolean; unpost?: boolean };
}

export interface PurchaseAdjustmentDetail extends PurchaseAdjustment {
  lines: PurchaseAdjustmentLineInput[];
}

/** Hóa đơn gốc có hàng trả mà chưa ghi đủ hóa đơn giảm thuế */
export interface PendingReturnTax {
  originalInvoiceId: number;
  invoiceSeries: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  supplierId: number | null;
  supplierName: string | null;
  returnCodes: string[];
  returnedAmount: number;
  returnedVatAmount: number;
  recordedVatAmount: number;
  remainingVatAmount: number;
  unpostedInvoiceNumbers: string[];
}

export interface AdjustmentWorkspaceLine {
  lineId: number;
  lineNo: number;
  itemName: string;
  unitText: string | null;
  quantity: number | null;
  vatRate: string | null;
  currentAmount: number;
  currentVatAmount: number;
  supported: boolean;
  unsupportedMessage: string | null;
  /** Tiền hàng còn thiếu; chỉ có số khi lý do là giảm tiền cho hàng không giao */
  missingAmount: number | null;
  /** Tiền hàng, thuế của hàng đã trả (lũy kế), chỉ để tham khảo */
  returnedAmount: number;
  returnedVatAmount: number;
}

export interface AdjustmentWorkspace {
  invoice: {
    id: number;
    invoiceSeries: string;
    invoiceNumber: string;
    invoiceDate: string;
    taxPeriodMonth: number;
    taxPeriodYear: number;
    supplierName: string | null;
    taxableAmount: number;
    vatAmount: number;
    totalAmount: number;
    isTaxDeductible: boolean;
    adjustmentReason: AdjustmentReason;
  };
  original: {
    id: number;
    invoiceSeries: string;
    invoiceNumber: string;
    invoiceDate: string;
    taxableAmount: number;
    vatAmount: number;
    totalAmount: number;
  } | null;
  lines: AdjustmentWorkspaceLine[];
  draft: PurchaseAdjustmentDetail | null;
  history: PurchaseAdjustment[];
  makerCheckerEnabled: boolean;
  blockedCode: string | null;
  blockedMessage: string | null;
  declarationNotice: string | null;
}
