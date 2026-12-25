import type { AdjustmentReason, PurchaseAdjustment } from './finance-adjustment';

export type LineType = 'goods' | 'promotion' | 'discount' | 'note';
export type Disposition = 'stock' | 'landed_cost' | 'expense' | 'ignore';
export type SettlementStatus = 'unmatched' | 'in_transit' | 'settled';
export type SuggestionConfidence = 'exact' | 'code' | 'similar';

/** Dòng hàng nguyên văn trên hóa đơn, đọc từ XML và gửi lên khi lưu */
export interface TaxInvoiceLineInput {
  lineNo: number;
  lineType: LineType;
  itemCode: string | null;
  itemName: string;
  unitText: string | null;
  quantity: number | null;
  unitPrice: number | null;
  amount: number;
  /** Mã thuế suất như `VatRate`; null khi hóa đơn không ghi */
  vatRate: string | null;
}

export interface ItemSuggestion {
  warehouseItemId: number;
  itemCode: string;
  itemName: string;
  unit: string;
  conversionFactor: number | null;
  confidence: SuggestionConfidence;
  score: number;
}

export interface TaxInvoiceLine extends TaxInvoiceLineInput {
  id: number;
  disposition: Disposition;
  warehouseItemId: number | null;
  warehouseItemCode: string | null;
  warehouseItemName: string | null;
  warehouseUnit: string | null;
  conversionFactor: number | null;
  expenseAccountId: number | null;
  projectId: number | null;
  suggestions: ItemSuggestion[];
}

export interface TaxInvoiceLines {
  lines: TaxInvoiceLine[];
  linesTotal: number;
  headerAmount: number;
}

export interface LineMappingItem {
  lineId: number;
  disposition: Disposition;
  warehouseItemId: number | null;
  conversionFactor: number | null;
  expenseAccountId: number | null;
  projectId: number | null;
  remember: boolean;
}

export interface LineMappingRequest {
  items: LineMappingItem[];
}

export interface SupplierItemMapping {
  id: number;
  supplierId: number;
  supplierName: string;
  invoiceItemCode: string;
  invoiceItemName: string;
  invoiceUnit: string;
  warehouseItemId: number;
  warehouseItemCode: string;
  warehouseItemName: string;
  conversionFactor: number;
  confirmedAt: string;
}

export interface SupplierItemMappingQueryParams {
  supplierId?: number;
  search?: string;
  limit?: number;
  offset?: number;
}

// --- Đối chiếu hóa đơn mua với phiếu kho ---
export type SettlementRoundStatus = 'draft' | 'posted' | 'voided';
export type ShortageMode = 'in_transit' | 'claim' | 'write_off' | 'compensation';

export interface SettlementAllocationInput {
  taxInvoiceLineId: number;
  /** Đúng một trong `receiptItemId` / `glassOrderId` có giá trị */
  receiptItemId: number | null;
  glassOrderId: number | null;
  receiptQuantity: number | null;
  /** Chỉ dòng khớp theo tiền; null = lấy hết phần còn lại */
  invoiceQuantity: number | null;
  /** Chỉ đơn kính: tiền trước thuế sửa tay (nguyên đồng); null = chia tự động */
  invoiceAmount: number | null;
}

export interface SettlementInput {
  taxInvoiceId: number;
  shortageMode: ShortageMode | null;
  costDeductible: boolean;
  vatCostDeductible: boolean;
  note: string | null;
  allocations: SettlementAllocationInput[];
}

export interface SettlementEntry {
  voucherPart: 'invoice' | 'goods' | 'reversal';
  debitAccountCode: string;
  creditAccountCode: string;
  amount: number;
  projectId: number | null;
  projectName: string | null;
  warehouseItemName: string | null;
  isTaxDeductible: boolean;
  description: string;
}

export interface SettlementIssue {
  code: string;
  message: string;
}

export interface SettlementAllocationAmount {
  taxInvoiceLineId: number;
  receiptItemId: number | null;
  glassOrderId: number | null;
  receiptQuantity: number | null;
  invoiceQuantity: number;
  invoiceAmount: number;
  vatCostAmount: number;
  receiptAmount: number;
  varianceAmount: number;
  stockVariance: number;
  consumedVariance: number;
  overTolerance: boolean;
  /** Đơn kính chưa có chứng từ: chi phí ghi đúng bằng tiền hóa đơn */
  isDirect: boolean;
  splitBasis: SplitBasis | null;
  areaM2: number | null;
}

export type SplitBasis = 'order_amount' | 'reference_price' | 'area' | 'manual';

export interface SettlementPreview {
  invoicePostingDate: string | null;
  goodsPostingDate: string | null;
  invoiceTotal: number;
  matchedAmount: number;
  receiptAmount: number;
  varianceAmount: number;
  stockVariance: number;
  consumedVariance: number;
  vatAmount: number;
  releasedAmount: number;
  unmatchedAmount: number;
  overTolerance: boolean;
  noteRequired: boolean;
  allocations: SettlementAllocationAmount[];
  entries: SettlementEntry[];
  missingVoucherReceiptCodes: string[];
  blockers: SettlementIssue[];
  warnings: SettlementIssue[];
  previewToken: string;
}

export interface PurchaseSettlement {
  id: number;
  taxInvoiceId: number;
  invoiceSeries: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceTotal: number;
  supplierId: number;
  supplierName: string;
  status: SettlementRoundStatus;
  shortageMode: ShortageMode | null;
  varianceAmount: number;
  stockVariance: number;
  pendingAmount: number;
  overTolerance: boolean;
  /** Vòng đã ghi sổ mới nhất của hóa đơn; số còn chờ của vòng cũ không còn đúng */
  isCurrentRound: boolean;
  /** Đã hủy nhưng chứng từ thuế của hóa đơn vẫn được giữ trên sổ */
  taxVoucherKept: boolean;
  note: string | null;
  invoiceVoucherId: number | null;
  invoiceVoucherNo: string | null;
  goodsVoucherId: number | null;
  goodsVoucherNo: string | null;
  reversalVoucherId: number | null;
  reversalVoucherNo: string | null;
  adjustmentReceiptId: number | null;
  reversalReceiptId: number | null;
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

export interface PurchaseSettlementDetail extends PurchaseSettlement {
  costDeductible: boolean;
  vatCostDeductible: boolean;
  allocations: SettlementAllocationInput[];
}

export interface SettlementInvoiceLine {
  id: number;
  lineNo: number;
  itemCode: string | null;
  itemName: string;
  unitText: string | null;
  quantity: number | null;
  amount: number;
  disposition: Disposition;
  warehouseItemId: number | null;
  warehouseItemName: string | null;
  conversionFactor: number | null;
  matchByAmount: boolean;
  remainingQuantity: number | null;
  remainingAmount: number;
  /** Tiền trước thuế còn lại của dòng */
  remainingBaseAmount: number;
}

export interface SettlementCandidate {
  receiptItemId: number | null;
  glassOrderId: number | null;
  sourceId: number;
  sourceCode: string;
  sourceDate: string;
  warehouseItemId: number | null;
  itemCode: string | null;
  itemName: string;
  unit: string | null;
  remainingQuantity: number | null;
  unitPrice: number;
  remainingAmount: number;
  voucherId: number | null;
  voucherNo: string | null;
  blockedCode: string | null;
  /** Các trường dưới chỉ có nghĩa với đơn kính */
  supplierId: number | null;
  projectName: string | null;
  areaM2: number | null;
  isAreaMatch: boolean;
}

export interface SettlementWorkspace {
  invoice: {
    id: number;
    invoiceSeries: string;
    invoiceNumber: string;
    invoiceDate: string;
    supplierId: number | null;
    supplierName: string | null;
    taxableAmount: number;
    vatAmount: number;
    totalAmount: number;
    isTaxDeductible: boolean;
    settlementStatus: SettlementStatus | null;
    /** Khác null: đây là hóa đơn điều chỉnh, ghi ở màn điều chỉnh */
    adjustmentReason: AdjustmentReason | null;
    relatedInvoiceId: number | null;
  };
  /** Các lần điều chỉnh của hóa đơn gốc này, mới trước */
  adjustments: PurchaseAdjustment[];
  lines: SettlementInvoiceLine[];
  candidates: SettlementCandidate[];
  candidatesTruncated: boolean;
  suggestedAllocations: SettlementAllocationInput[];
  draft: PurchaseSettlementDetail | null;
  /** Hóa đơn từng ghi sổ là cước chở hàng, kể cả đã hủy */
  hasFreightHistory: boolean;
  history: PurchaseSettlement[];
  pendingMode: ShortageMode | null;
  pendingAmount: number;
  makerCheckerEnabled: boolean;
  blockedCode: string | null;
}

export interface UnmatchedPurchaseSupplier {
  supplierId: number;
  supplierName: string;
  pendingMode: 'in_transit' | 'claim' | 'both';
  pendingAmount: number;
  blocking: boolean;
  matchedAfterPeriodEnd: boolean;
  doubleCountedAmount: number;
  receiptCodes: string[];
}

/** Vị trí của hôm nay so với cuối kỳ: đã qua, đúng ngày cuối, chưa tới */
export type PeriodLockTiming = 'ended' | 'last_day' | 'not_ended';

export interface SettlementPeriodCheck {
  year: number;
  month: number;
  confirmationRequired: boolean;
  suppliers: UnmatchedPurchaseSupplier[];
  lockTiming: PeriodLockTiming;
  /** Tháng cuối năm tài chính còn lệch kho cần xử lý: khóa phải xác nhận kèm ghi chú */
  inventoryConfirmationRequired: boolean;
  /** null khi hỏi kèm `yearEndInventoryOnly` cho tháng không phải cuối năm tài chính */
  inventory: {
    differenceCount: number;
    absoluteDifference: number;
    actionRequiredCount: number;
    unpricedOpeningCount: number;
    lateReceiptCount: number;
  } | null;
}

export interface SettlementQueryParams {
  status?: SettlementRoundStatus;
  supplierId?: number;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface SettlementPostRequest {
  previewToken: string;
}

export interface SettlementVoidRequest {
  reason: string;
  previewToken: string;
}
