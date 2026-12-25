// --- Cước của nhà cung cấp khác cộng vào giá hàng ---
import type { SettlementEntry, SettlementIssue } from './finance-settlement';

export type FreightMethod = 'value' | 'weight' | 'manual';
export type PurchaseFreightStatus = 'draft' | 'posted' | 'voided';

export interface PurchaseFreightLineInput {
  receiptItemId: number;
  /** Bắt buộc khi chia nhập tay, cách chia khác gửi null */
  amount: number | null;
}

export interface PurchaseFreightInput {
  /** Hóa đơn cước */
  taxInvoiceId: number;
  method: FreightMethod;
  costDeductible: boolean;
  note: string | null;
  lines: PurchaseFreightLineInput[];
}

export interface PurchaseFreightShare {
  receiptItemId: number;
  amount: number;
  vatAmount: number;
}

export interface PurchaseFreightPreview {
  postingDate: string | null;
  vatPostingDate: string | null;
  stockVariance: number;
  consumedVariance: number;
  vatAmount: number;
  payableDelta: number;
  shares: PurchaseFreightShare[];
  entries: SettlementEntry[];
  blockers: SettlementIssue[];
  warnings: SettlementIssue[];
  previewToken: string | null;
}

export interface PurchaseFreight {
  id: number;
  taxInvoiceId: number;
  status: PurchaseFreightStatus;
  method: FreightMethod;
  amount: number;
  vatAmount: number;
  stockVariance: number;
  consumedVariance: number;
  receiptCodes: string[];
  invoiceVoucherId: number | null;
  invoiceVoucherNo: string | null;
  goodsVoucherId: number | null;
  goodsVoucherNo: string | null;
  reversalVoucherId: number | null;
  reversalVoucherNo: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
  postedByName: string | null;
  postedAt: string | null;
  voidedByName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  _can?: { update?: boolean; delete?: boolean; post?: boolean; unpost?: boolean };
}

export interface PurchaseFreightDetailLine {
  receiptItemId: number;
  receiptCode: string;
  itemCode: string | null;
  itemName: string;
  unit: string | null;
  quantity: number;
  receiptAmount: number;
  theoreticalKg: number | null;
  amount: number | null;
}

export interface PurchaseFreightDetail extends PurchaseFreight {
  costDeductible: boolean;
  lines: PurchaseFreightDetailLine[];
}

export interface FreightReceiptLine {
  receiptItemId: number;
  itemCode: string | null;
  itemName: string;
  unit: string | null;
  quantity: number;
  amount: number;
  theoreticalKg: number | null;
}

export interface FreightReceipt {
  id: number;
  code: string;
  approvedDate: string;
  supplierName: string | null;
  totalAmount: number;
  /** Cước đã cộng vào phiếu này trước đó */
  freightAmount: number;
  lines: FreightReceiptLine[];
}

export interface FreightReceiptQueryParams {
  search?: string;
  fromDate?: string;
  toDate?: string;
  offset: number;
  limit: number;
}

export interface FreightWorkspace {
  invoice: {
    id: number;
    invoiceSeries: string;
    invoiceNumber: string;
    invoiceDate: string;
    supplierName: string | null;
    taxableAmount: number;
    vatAmount: number;
    totalAmount: number;
    isTaxDeductible: boolean;
  };
  blockedCode: string | null;
  blockedMessage: string | null;
  makerCheckerEnabled: boolean;
  draft: PurchaseFreightDetail | null;
  history: PurchaseFreight[];
}
