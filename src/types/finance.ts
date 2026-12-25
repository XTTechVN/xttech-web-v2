import type { AdjustmentReason } from './finance-adjustment';
import type { SettlementStatus, TaxInvoiceLineInput } from './finance-settlement';
import type {
  OverheadAllocationBasis,
  OverheadAllocationMode,
  OverheadPoolAccountLine,
  OverheadProjectAdjustment,
  OverheadRule,
  OverheadCapacityFigures,
  OverheadWarning,
} from './finance-overhead';

export type AccountingRegime = 'tt99' | 'tt133';

export type AccountRegimeScope = 'tt99' | 'tt133' | 'both';

export type FilingFrequency = 'monthly' | 'quarterly';

export type MaturityTerm = 'short_term' | 'long_term';

export type AccountNature = 'debit' | 'credit' | 'both' | 'no_balance';

export type AccountCategory =
  | 'asset'
  | 'liability'
  | 'equity'
  | 'revenue'
  | 'expense'
  | 'summary';

export type CostFlowType = 'expense' | 'income' | 'both';

export type CostGroup =
  | 'direct_material'
  | 'direct_labor'
  | 'factory_overhead'
  | 'subcontract'
  | 'selling'
  | 'admin'
  | 'other';

export type VoucherType =
  | 'cash_receipt'
  | 'cash_payment'
  | 'bank_receipt'
  | 'bank_payment'
  | 'general_journal'
  | 'closing_entry'
  | 'opening_balance';

export type VoucherStatus = 'draft' | 'posted' | 'voided';

export type ReportViewMode = 'all' | 'tax_deductible_only' | 'non_deductible_only';

export type PartnerType = 'customer' | 'supplier' | 'employee' | 'other';

export type VatRate = '0' | '5' | '8' | '10' | 'kct' | 'kknt';

export type TaxInvoiceDirection = 'input' | 'output';

export type TaxInvoiceStatus = 'active' | 'cancelled' | 'adjusted' | 'replaced';

export type VoucherLineKind = 'principal' | 'vat' | 'closing';

export type SourceQueueType =
  | 'project_payment'
  | 'warehouse_receipt'
  | 'glass_order'
  | 'payroll'
  | 'project_acceptance';

export type FinancePageKey =
  | 'overview'
  | 'cash'
  | 'bank'
  | 'debts'
  | 'closing'
  | 'tax'
  | 'reports'
  | 'statutory'
  | 'settings';

// =========================================================================
// 1. FINANCE SETTINGS & SEEDING
// =========================================================================
export type CashCountStatus = 'draft' | 'confirmed' | 'voided';

export interface FinanceSetting {
  id: number;
  code: string;
  accountingRegime: AccountingRegime;
  fiscalYearStartMonth: number;
  nonCashVatThreshold: number;
  settlementTolerancePercent?: number;
  settlementToleranceAmount?: number;
  settlementInvoiceCap?: number;
  settlementLumpThreshold: number;
  settlementWeightPercent: number;
  settlementYearEndThreshold: number;
  enforceMakerChecker?: boolean;
  nonInvoiceMediumThreshold?: number;
  nonInvoiceLargeThreshold?: number;
  defaultCashAccountCode: string;
  defaultBankAccountCode: string;
  defaultVatInputCode: string;
  defaultVatOutputCode: string;
  taxpayerName?: string | null;
  taxCode?: string | null;
  registeredAddress?: string | null;
  provinceCode?: string | null;
  taxAuthorityCode?: string | null;
  taxAuthorityName?: string | null;
  legalRepresentative?: string | null;
  chiefAccountant?: string | null;
  preparerName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  vatFilingFrequency?: FilingFrequency;
  pitFilingFrequency?: FilingFrequency;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceSettingUpdate {
  accountingRegime?: AccountingRegime;
  fiscalYearStartMonth?: number;
  nonCashVatThreshold?: number;
  settlementTolerancePercent?: number;
  settlementToleranceAmount?: number;
  settlementInvoiceCap?: number;
  settlementLumpThreshold?: number;
  settlementWeightPercent?: number;
  settlementYearEndThreshold?: number;
  enforceMakerChecker?: boolean;
  nonInvoiceMediumThreshold?: number;
  nonInvoiceLargeThreshold?: number;
  defaultCashAccountCode?: string;
  defaultBankAccountCode?: string;
  defaultVatInputCode?: string;
  defaultVatOutputCode?: string;
  taxpayerName?: string | null;
  taxCode?: string | null;
  registeredAddress?: string | null;
  provinceCode?: string | null;
  taxAuthorityCode?: string | null;
  taxAuthorityName?: string | null;
  legalRepresentative?: string | null;
  chiefAccountant?: string | null;
  preparerName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  vatFilingFrequency?: FilingFrequency;
  pitFilingFrequency?: FilingFrequency;
}

export interface FinanceSeedResult {
  regime?: AccountingRegime;
  accountsCreated: number;
  accountsSkipped: number;
  costItemsCreated: number;
  templatesCreated: number;
  settingCreated: boolean;
  message?: string | null;
}

// =========================================================================
// 2. CHART OF ACCOUNTS (HỆ THỐNG TÀI KHOẢN)
// =========================================================================
export interface Account {
  id: number;
  accountCode: string;
  name: string;
  englishName: string | null;
  regime: AccountRegimeScope;
  parentId: number | null;
  level: number;
  isPostable: boolean;
  nature: AccountNature;
  category: AccountCategory;
  trackCustomer: boolean;
  trackSupplier: boolean;
  trackEmployee: boolean;
  trackProject: boolean;
  trackCostItem: boolean;
  trackBankAccount: boolean;
  trackItem: boolean;
  isDeprecatedTt99?: boolean;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface AccountTreeNode extends Account {
  children: AccountTreeNode[];
}

export interface AccountCreate {
  accountCode: string;
  name: string;
  englishName?: string | null;
  regime?: AccountRegimeScope;
  parentId?: number | null;
  level?: number;
  isPostable?: boolean;
  nature: AccountNature;
  category: AccountCategory;
  trackCustomer?: boolean;
  trackSupplier?: boolean;
  trackEmployee?: boolean;
  trackProject?: boolean;
  trackCostItem?: boolean;
  trackBankAccount?: boolean;
  trackItem?: boolean;
  isActive?: boolean;
}

export interface AccountUpdate {
  accountCode?: string;
  name?: string;
  englishName?: string | null;
  regime?: AccountRegimeScope;
  parentId?: number | null;
  level?: number;
  isPostable?: boolean;
  nature?: AccountNature;
  category?: AccountCategory;
  trackCustomer?: boolean;
  trackSupplier?: boolean;
  trackEmployee?: boolean;
  trackProject?: boolean;
  trackCostItem?: boolean;
  trackBankAccount?: boolean;
  trackItem?: boolean;
  isActive?: boolean;
}

export interface AccountQueryParams {
  search?: string;
  regime?: AccountRegimeScope;
  category?: AccountCategory;
  isPostable?: boolean;
  isActive?: boolean;
  parentId?: number;
  tree?: boolean;
  offset?: number;
  limit?: number;
}

// =========================================================================
// 3. BANK ACCOUNTS, COST ITEMS, AUTO POSTING TEMPLATES
// =========================================================================
export interface BankAccount {
  id: number;
  code: string;
  accountNumber: string;
  bankCode: string;
  bankName: string;
  branchName: string | null;
  accountHolder: string;
  glAccountId: number;
  glAccountCode?: string | null;
  glAccountName?: string | null;
  openingBalance: number;
  currentBalance: number;
  jetpayStatus: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface BankAccountCreate {
  code: string;
  accountNumber: string;
  bankCode: string;
  bankName: string;
  branchName?: string | null;
  accountHolder: string;
  glAccountId: number;
  openingBalance: number;
  jetpayStatus?: string;
  isActive?: boolean;
}

export interface BankAccountUpdate {
  code?: string;
  accountNumber?: string;
  bankCode?: string;
  bankName?: string;
  branchName?: string | null;
  accountHolder?: string;
  glAccountId?: number;
  openingBalance?: number;
  jetpayStatus?: string;
  isActive?: boolean;
}

export interface BankAccountQueryParams {
  search?: string;
  isActive?: boolean;
  offset?: number;
  limit?: number;
}

export interface CostItem {
  id: number;
  code: string;
  name: string;
  flowType: CostFlowType;
  costGroup: CostGroup;
  defaultIsTaxDeductible: boolean;
  defaultCashflowCode?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CostItemCreate {
  code: string;
  name: string;
  flowType: CostFlowType;
  costGroup: CostGroup;
  defaultIsTaxDeductible?: boolean;
  defaultCashflowCode?: string | null;
  isActive?: boolean;
}

export interface CostItemUpdate {
  code?: string;
  name?: string;
  flowType?: CostFlowType;
  costGroup?: CostGroup;
  defaultIsTaxDeductible?: boolean;
  defaultCashflowCode?: string | null;
  isActive?: boolean;
}

export interface CostItemQueryParams {
  search?: string;
  flowType?: CostFlowType;
  costGroup?: CostGroup;
  isActive?: boolean;
  offset?: number;
  limit?: number;
}

export interface AutoPostingTemplate {
  id: number;
  code: string;
  name: string;
  voucherType: VoucherType;
  regime: AccountingRegime;
  debitAccountId: number;
  debitAccountCode?: string | null;
  debitAccountName?: string | null;
  creditAccountId: number;
  creditAccountCode?: string | null;
  creditAccountName?: string | null;
  defaultCostItemId: number | null;
  defaultCostItemCode?: string | null;
  defaultCostItemName?: string | null;
  defaultHasValidInvoice: boolean;
  defaultCashflowCode?: string | null;
  requiresProject: boolean;
  workshopVisible: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AutoPostingTemplateCreate {
  code: string;
  name: string;
  voucherType: VoucherType;
  regime: AccountingRegime;
  debitAccountId: number;
  creditAccountId: number;
  defaultCostItemId?: number | null;
  defaultHasValidInvoice: boolean;
  defaultCashflowCode?: string | null;
  requiresProject?: boolean;
  workshopVisible?: boolean;
  sortOrder?: number;
  isActive?: boolean;
}

export interface AutoPostingTemplateUpdate {
  code?: string;
  name?: string;
  voucherType?: VoucherType;
  regime?: AccountingRegime;
  debitAccountId?: number;
  creditAccountId?: number;
  defaultCostItemId?: number | null;
  defaultHasValidInvoice?: boolean;
  defaultCashflowCode?: string | null;
  requiresProject?: boolean;
  workshopVisible?: boolean;
  sortOrder?: number;
  isActive?: boolean;
}

export interface AutoPostingTemplateQueryParams {
  search?: string;
  voucherType?: VoucherType;
  regime?: AccountingRegime;
  workshopVisible?: boolean;
  isActive?: boolean;
  offset?: number;
  limit?: number;
}

// =========================================================================
// 4. VOUCHERS & TAX INVOICES
// =========================================================================
export interface VoucherAttachment {
  fileName: string;
  fileUrl: string;
  fileSize?: number | null;
  mimeType?: string | null;
  uploadedAt?: string | null;
}

export interface VoucherLine {
  id: number;
  voucherId: number;
  lineOrder: number;
  lineKind: VoucherLineKind;
  description: string;
  debitAccountId: number;
  debitAccountCode?: string | null;
  debitAccountName?: string | null;
  creditAccountId: number;
  creditAccountCode?: string | null;
  creditAccountName?: string | null;
  amount: number;
  debitBankAccountId: number | null;
  creditBankAccountId: number | null;
  projectId: number | null;
  projectCode?: string | null;
  projectName?: string | null;
  departmentId: number | null;
  departmentName?: string | null;
  costItemId: number | null;
  costItemCode?: string | null;
  costItemName?: string | null;
  customerId: number | null;
  customerName?: string | null;
  supplierId: number | null;
  supplierName?: string | null;
  warehouseItemId: number | null;
  warehouseItemName?: string | null;
  employeeId: string | null;
  employeeName?: string | null;
  quantity: number | null;
  unit: string | null;
  unitPrice: number | null;
  cashflowCode?: string | null;
  maturityTerm?: MaturityTerm | null;
  isTaxDeductible: boolean;
}

export interface VoucherLineInput {
  lineOrder?: number;
  lineKind?: VoucherLineKind;
  description: string;
  debitAccountId: number;
  creditAccountId: number;
  amount: number;
  debitBankAccountId?: number | null;
  creditBankAccountId?: number | null;
  projectId?: number | null;
  departmentId?: number | null;
  costItemId?: number | null;
  customerId?: number | null;
  supplierId?: number | null;
  warehouseItemId?: number | null;
  employeeId?: string | null;
  quantity?: number | null;
  unit?: string | null;
  unitPrice?: number | null;
  cashflowCode?: string | null;
  maturityTerm?: MaturityTerm | null;
  isTaxDeductible?: boolean | null;
}

export interface VatBreakdownItem {
  itemName?: string | null;
  vatRate: VatRate;
  taxableAmount: number;
  vatAmount: number;
  totalAmount: number;
  vatReturnIndicator?: string | null;
}

export interface TaxInvoice {
  id: number;
  voucherId: number | null;
  voucherNo?: string | null;
  direction: TaxInvoiceDirection;
  invoiceTemplateCode: string | null;
  invoiceSeries: string;
  invoiceNumber: string;
  invoiceDate: string;
  partnerTaxCode: string;
  partnerName: string;
  partnerAddress: string | null;
  customerId: number | null;
  customerName?: string | null;
  supplierId: number | null;
  supplierName?: string | null;
  taxableAmount: number;
  vatRate: VatRate;
  vatAmount: number;
  totalAmount: number;
  vatAccountId: number | null;
  vatAccountCode?: string | null;
  vatBreakdown: VatBreakdownItem[];
  vatReturnIndicator?: string | null;
  isTaxDeductible: boolean;
  /** null: không áp dụng đối chiếu (đầu ra, hoặc đã gắn chứng từ kiểu cũ) */
  settlementStatus: SettlementStatus | null;
  lineCount: number;
  /** Hóa đơn gốc và lý do điều chỉnh: cùng có hoặc cùng null */
  relatedInvoiceId: number | null;
  adjustmentReason: AdjustmentReason | null;
  relatedInvoiceLabel: string | null;
  xmlFileUrl: string | null;
  pdfFileUrl: string | null;
  xmlRawMeta: Record<string, unknown> | null;
  taxPeriodMonth: number;
  taxPeriodYear: number;
  status: TaxInvoiceStatus | string;
  /** Hạn đặt tay; null là theo mặc định (ngày hóa đơn + số ngày được nợ) */
  dueDate: string | null;
  /** Hạn đang áp dụng; null khi chưa có hạn hoặc hóa đơn đầu ra */
  effectiveDueDate: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface TaxInvoiceDueDatePayload {
  dueDate: string | null;
}

export interface TaxInvoiceCreate {
  voucherId?: number | null;
  direction: TaxInvoiceDirection;
  invoiceTemplateCode?: string | null;
  invoiceSeries: string;
  invoiceNumber: string;
  invoiceDate: string;
  partnerTaxCode: string;
  partnerName: string;
  partnerAddress?: string | null;
  customerId?: number | null;
  supplierId?: number | null;
  taxableAmount: number;
  vatRate: VatRate;
  vatAmount: number;
  totalAmount: number;
  vatAccountId?: number | null;
  vatBreakdown?: VatBreakdownItem[];
  vatReturnIndicator?: string | null;
  isTaxDeductible?: boolean;
  xmlFileUrl?: string | null;
  pdfFileUrl?: string | null;
  xmlRawMeta?: Record<string, unknown> | null;
  taxPeriodMonth?: number;
  taxPeriodYear?: number;
  lines?: TaxInvoiceLineInput[];
  status?: TaxInvoiceStatus;
  relatedInvoiceId?: number | null;
  adjustmentReason?: AdjustmentReason | null;
}

export interface TaxInvoiceUpdate {
  voucherId?: number | null;
  direction?: TaxInvoiceDirection;
  invoiceTemplateCode?: string | null;
  invoiceSeries?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  partnerTaxCode?: string;
  partnerName?: string;
  partnerAddress?: string | null;
  customerId?: number | null;
  supplierId?: number | null;
  taxableAmount?: number;
  vatRate?: VatRate;
  vatAmount?: number;
  totalAmount?: number;
  vatAccountId?: number | null;
  vatBreakdown?: VatBreakdownItem[];
  vatReturnIndicator?: string | null;
  isTaxDeductible?: boolean;
  xmlFileUrl?: string | null;
  pdfFileUrl?: string | null;
  xmlRawMeta?: Record<string, unknown> | null;
  taxPeriodMonth?: number;
  taxPeriodYear?: number;
  status?: TaxInvoiceStatus | string;
  lines?: TaxInvoiceLineInput[];
  relatedInvoiceId?: number | null;
  adjustmentReason?: AdjustmentReason | null;
}

export interface TaxInvoiceQueryParams {
  settlementStatus?: SettlementStatus;
  search?: string;
  direction?: TaxInvoiceDirection;
  vatRate?: VatRate;
  taxPeriodMonth?: number;
  taxPeriodYear?: number;
  isTaxDeductible?: boolean;
  status?: string;
  partnerTaxCode?: string;
  voucherId?: number;
  /** true: chỉ hóa đơn chưa gắn chứng từ */
  unlinked?: boolean;
  fromDate?: string;
  toDate?: string;
  offset?: number;
  limit?: number;
}

/** Liên kết với hóa đơn trước mà XML ghi */
export interface XmlInvoiceRelation {
  type: 'replace' | 'adjust';
  series: string | null;
  number: string | null;
  date: string | null;
}

export interface ParsedEinvoiceXmlMeta {
  mccqt?: string | null;
  currencyCode?: string | null;
  sellerTaxCode?: string | null;
  sellerName?: string | null;
  sellerAddress?: string | null;
  buyerTaxCode?: string | null;
  buyerName?: string | null;
  buyerAddress?: string | null;
  rootTag?: string | null;
  invoiceRelation?: XmlInvoiceRelation | null;
  [key: string]: unknown;
}

/** Dòng thuế suất đọc từ XML: `vatRate` null khi tệp không xác định được, người dùng phải chọn trước khi lưu */
export interface ParsedVatBreakdownItem extends Omit<VatBreakdownItem, 'vatRate'> {
  vatRate: VatRate | null;
}

export interface ParsedEinvoiceXml {
  direction: TaxInvoiceDirection;
  invoiceTemplateCode: string | null;
  invoiceSeries: string;
  invoiceNumber: string;
  invoiceDate: string | null;
  partnerTaxCode: string;
  partnerName: string;
  partnerAddress: string | null;
  taxableAmount: number;
  vatRate: VatRate | null;
  vatAmount: number;
  totalAmount: number;
  vatBreakdown: ParsedVatBreakdownItem[];
  xmlFileUrl: string | null;
  xmlRawMeta: ParsedEinvoiceXmlMeta | null;
  suggestedSupplierId: number | null;
  suggestedCustomerId: number | null;
  isDuplicate: boolean;
  warnings: string[];
  lines: TaxInvoiceLineInput[];
  relationType: 'replace' | 'adjust' | null;
  relatedInvoiceSeries: string | null;
  relatedInvoiceNumber: string | null;
  relatedInvoiceDate: string | null;
  suggestedRelatedInvoiceId: number | null;
}

// Thao tác Backend cho phép trên một chứng từ (quyền, trạng thái, maker-checker). Khóa kỳ không nằm trong cờ.
export interface VoucherCan {
  update: boolean;
  delete: boolean;
  post: boolean;
  unpost: boolean;
  void: boolean;
  approve_non_invoice: boolean;
  cashier_confirm: boolean;
}

export interface VoucherSummary {
  id: number;
  /** null: không có thao tác nào */
  _can: VoucherCan | null;
  voucherNo: string;
  voucherType: VoucherType;
  voucherDate: string;
  postingDate: string;
  status: VoucherStatus;
  hasValidInvoice: boolean;
  nonCashWarning: boolean;
  isTaxDeductible: boolean;
  bankAccountId: number | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  autoPostingTemplateId: number | null;
  partnerType: PartnerType | null;
  customerId: number | null;
  supplierId: number | null;
  employeeId: string | null;
  contactName: string | null;
  contactAddress: string | null;
  partnerName?: string | null;
  projectId: number | null;
  projectCode?: string | null;
  projectName?: string | null;
  departmentId: number | null;
  departmentName?: string | null;
  sourceType: SourceQueueType | string | null;
  sourceId: number | null;
  currencyCode: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  description: string;
  attachments: VoucherAttachment[];
  createdById: string | null;
  createdByName?: string | null;
  postedById: string | null;
  postedByName?: string | null;
  postedAt: string | null;
  voidedById: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  approvedById?: string | null;
  approvedByName?: string | null;
  approvedAt?: string | null;
  approvalNote?: string | null;
  cashierConfirmedById?: string | null;
  cashierConfirmedByName?: string | null;
  cashierConfirmedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface VoucherDetail extends VoucherSummary {
  lines: VoucherLine[];
  taxInvoices: TaxInvoice[];
  amountInWords: string;
  nonCashWarningMessage?: string | null;
  /** Tiền hàng trên chứng từ trừ tiền hàng trên hóa đơn; dương là chứng từ cao hơn */
  invoiceGoodsMismatch: number | null;
}

export interface VoucherCreate {
  voucherNo?: string | null;
  voucherType: VoucherType;
  voucherDate: string;
  postingDate?: string;
  hasValidInvoice: boolean;
  isTaxDeductible?: boolean | null;
  bankAccountId?: number | null;
  autoPostingTemplateId?: number | null;
  partnerType?: PartnerType | null;
  customerId?: number | null;
  supplierId?: number | null;
  employeeId?: string | null;
  contactName?: string | null;
  contactAddress?: string | null;
  projectId?: number | null;
  departmentId?: number | null;
  sourceType?: SourceQueueType | string | null;
  sourceId?: number | null;
  currencyCode?: string;
  subtotalAmount?: number | null;
  totalAmount?: number | null;
  description: string;
  attachments?: VoucherAttachment[];
  lines?: VoucherLineInput[];
  taxInvoiceIds?: number[];
}

export interface VoucherUpdate {
  voucherType?: VoucherType;
  voucherDate?: string;
  postingDate?: string;
  hasValidInvoice?: boolean;
  isTaxDeductible?: boolean | null;
  bankAccountId?: number | null;
  autoPostingTemplateId?: number | null;
  partnerType?: PartnerType | null;
  customerId?: number | null;
  supplierId?: number | null;
  employeeId?: string | null;
  contactName?: string | null;
  contactAddress?: string | null;
  projectId?: number | null;
  departmentId?: number | null;
  currencyCode?: string;
  description?: string;
  attachments?: VoucherAttachment[];
  lines?: VoucherLineInput[];
  taxInvoiceIds?: number[];
}

export interface VoucherQueryParams {
  search?: string;
  voucherType?: VoucherType;
  status?: VoucherStatus;
  hasValidInvoice?: boolean | null;
  isTaxDeductible?: boolean | null;
  bankAccountId?: number;
  projectId?: number;
  departmentId?: number;
  customerId?: number;
  supplierId?: number;
  employeeId?: string;
  partnerType?: PartnerType;
  sourceType?: SourceQueueType | string;
  /** Chỉ chứng từ chưa có hóa đơn đầu ra nào trỏ tới */
  missingInvoice?: boolean;
  fromDate?: string;
  toDate?: string;
  offset?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface VoucherVoidPayload {
  voidReason: string;
}

// =========================================================================
// 5. OPENING BALANCES, PERIOD LOCKS, SOURCE QUEUE & CLOSING
// =========================================================================
export interface OpeningBalanceEntry {
  accountId: number;
  accountCode: string;
  accountName: string;
  nature: AccountNature;
  debitBalance: number;
  creditBalance: number;
  bankAccountId?: number | null;
  bankAccountNumber?: string | null;
  customerId?: number | null;
  customerName?: string | null;
  supplierId?: number | null;
  supplierName?: string | null;
  employeeId?: string | null;
  employeeName?: string | null;
  projectId?: number | null;
  projectName?: string | null;
  maturityTerm?: MaturityTerm | null;
  note?: string | null;
}

export interface OpeningBalanceInputItem {
  accountId: number;
  debitBalance: number;
  creditBalance: number;
  bankAccountId?: number | null;
  customerId?: number | null;
  supplierId?: number | null;
  employeeId?: string | null;
  projectId?: number | null;
  maturityTerm?: MaturityTerm | null;
  note?: string | null;
}

export interface OpeningBalanceUpsertPayload {
  effectiveDate: string;
  description?: string;
  entries: OpeningBalanceInputItem[];
}

export interface PeriodLock {
  id: number;
  year: number;
  month: number;
  isLocked: boolean;
  lockedById: string | null;
  lockedByName?: string | null;
  lockedAt: string | null;
  isTaxFiled?: boolean;
  taxFiledAt?: string | null;
  taxFiledById?: string | null;
  taxFiledByName?: string | null;
  taxFilingRef?: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PeriodLockActionPayload {
  year: number;
  month: number;
  note?: string | null;
  confirmUnmatchedPurchases?: boolean;
  confirmInventoryMismatch?: boolean;
  /** Chỉ dùng khi khóa đúng ngày cuối tháng */
  confirmLastDay?: boolean;
}

export interface PeriodMarkTaxFiledPayload {
  year: number;
  month: number;
  taxFilingRef?: string | null;
  note?: string | null;
  confirmUnmatchedPurchases?: boolean;
  confirmInventoryMismatch?: boolean;
}

export interface SourceQueueItem {
  sourceType: SourceQueueType | string;
  sourceId: number;
  sourceCode: string;
  sourceDate: string;
  title: string;
  description: string;
  amount: number;
  partnerType: PartnerType | null;
  partnerId?: number | null;
  partnerName: string | null;
  projectId: number | null;
  projectCode?: string | null;
  projectName?: string | null;
  suggestedVoucherType: VoucherType;
  suggestedHasValidInvoice: boolean;
  suggestedTemplateId?: number | null;
  suggestedBankAccountId?: number | null;
  suggestedDebitAccountId?: number | null;
  suggestedCreditAccountId: number | null;
  suggestedCostItemId?: number | null;
  alreadyImported: boolean;
  /** Tiền hàng nhà cung cấp còn treo chờ đối chiếu; 0 khi không có */
  supplierPendingInvoiceAmount?: number;
  /** Số hóa đơn đang treo giao thiếu (cũ nhất) */
  supplierClaimInvoiceNumber?: string | null;
  existingVoucherId?: number | null;
  existingVoucherNo?: string | null;
  // Chỉ nguồn biên bản nghiệm thu có giá trị; nguồn khác trả null
  suggestedRevenueAmount: number | null;
  suggestedVatAmount: number | null;
  vatPercent: number | null;
  contractAmountBeforeVat: number | null;
  existingRevenueAmount: number | null;
  existingVatAmount: number | null;
  doorCount: number | null;
  blockedCode: AcceptanceBlockedCode | null;
  blockedMessage: string | null;
  skippedAt: string | null;
  skipReason: string | null;
  warnings: string[];
}

export type AcceptanceBlockedCode =
  | 'NO_SIGNED_CONTRACT'
  | 'HAS_APPENDIX'
  | 'DOOR_NOT_IN_CONTRACT'
  | 'NO_PASSED_DOOR'
  | 'CONTRACT_QUOTATION_MISMATCH'
  | 'ACCEPTANCE_NO_CUSTOMER';

export interface SourceQueueQueryParams {
  sourceType?: SourceQueueType | string;
  includeImported?: boolean;
  /** true: chỉ liệt kê biên bản đã đánh dấu ghi tay */
  skippedOnly?: boolean;
  fromDate?: string;
  toDate?: string;
  search?: string;
  offset?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SourceQueueImportPayload {
  sourceType: SourceQueueType | string;
  sourceId: number;
  voucherType?: VoucherType;
  autoPostingTemplateId?: number | null;
  bankAccountId?: number | null;
  debitAccountId?: number | null;
  creditAccountId?: number | null;
  costItemId?: number | null;
  hasValidInvoice?: boolean;
  voucherDate?: string;
  postingDate?: string;
  description?: string;
  autoPost?: boolean;
  /** Cùng có hoặc cùng không, chỉ cho nguồn biên bản nghiệm thu */
  revenueAmount?: number;
  vatAmount?: number;
}

/** Các bước kết chuyển cuối kỳ, theo thứ tự hạch toán */
export type ClosingStepCode =
  | 'wip_to_154'
  | 'cogs_154_to_632'
  | 'revenue_deduction_to_511'
  | 'revenue_to_911'
  | 'expense_to_911'
  | 'cit_accrual'
  | 'cit_to_911'
  | 'result_to_4212'
  | 'retained_earnings_rollover';

export type ClosingCheckLevel = 'blocker' | 'warning' | 'info';

export type ClosingCheckCode =
  | 'PERIOD_LOCKED'
  | 'PERIOD_TAX_FILED'
  | 'CLOSING_ACCOUNT_MISSING'
  | 'UNALLOCATED_OVERHEAD'
  | 'UNPOSTED_VOUCHERS'
  | 'DEPRECIATION_NOT_RUN'
  | 'PRIOR_PERIOD_NOT_CLOSED'
  | 'LATER_PERIOD_CLOSED'
  | 'WIP_NEGATIVE'
  | 'REVENUE_WITHOUT_COGS'
  | 'COMPLETED_PROJECT_WIP_REMAINS'
  | 'RETAINED_EARNINGS_NOT_ROLLED'
  | 'FOREIGN_CURRENCY_VOUCHERS'
  | 'LEGACY_CLOSING_AMBIGUOUS'
  | 'NEXT_YEAR_ROLLOVER_EXISTS'
  | 'CIT_OVER_ACCRUED'
  | 'GLASS_ORDER_UNPRICED'
  | 'INVENTORY_GL_MISMATCH'
  | 'ACCEPTANCE_REVENUE_UNBOOKED';

/** Tab đích khi bấm "Đi tới" ở một mục kiểm tra (khớp tab con của Tổng hợp & khóa sổ) */
export type ClosingCheckTarget =
  | 'overhead_allocation'
  | 'fixed_asset_depreciation'
  | 'journal'
  | 'period_locks'
  | 'inventory_reconciliation';

export type CogsReason =
  | 'completed'
  | 'handed_over'
  | 'acceptance_signed'
  | 'revenue_in_period'
  | 'manual';

export type ClosingPeriodStatus = 'posted' | 'voided';

/** Số giá vốn 154 -> 632 kế toán chọn cho một công trình (`projectId` null = phần không gắn công trình) */
export interface CogsSelection {
  projectId: number | null;
  amount: number;
}

export interface ClosingPreviewRequest {
  year: number;
  month: number;
  /** Chỉ gửi ở POST preview */
  postingDate?: string | null;
  /** Chỉ gửi ở POST preview. null = dùng gợi ý; mảng = đúng danh sách đã chọn, công trình vắng mặt = 0 */
  cogsSelections?: CogsSelection[] | null;
  /** Chỉ gửi ở POST preview. null = số gợi ý; 0 = không trích kỳ này */
  citAmount?: number | null;
}

export interface ClosingExecuteRequest {
  year: number;
  month: number;
  postingDate: string | null;
  description: string | null;
  /** Kỳ đã kết chuyển thì phải gửi true để hủy bộ cũ và lập lại */
  replaceExisting: boolean;
  /** null = dùng gợi ý của hệ thống */
  cogsSelections: CogsSelection[] | null;
  /** Số thuế TNDN trích kỳ này: null = số gợi ý; 0 = không trích */
  citAmount: number | null;
}

/** Thuế TNDN tạm tính lũy kế từ đầu năm tài chính tới hết kỳ kết chuyển */
export interface ClosingCitInfo {
  ratePercent: number;
  isQuarterEnd: boolean;
  /** Quý theo năm tài chính (1-4) */
  quarter: number;
  ytdFromDate: string;
  ytdProfitBeforeTax: number;
  ytdNonDeductible: number;
  ytdTaxableIncome: number;
  ytdEstimatedCit: number;
  /** Thuế TNDN đã trích (8211) từ đầu năm, không gồm bộ kết chuyển của kỳ đang xem */
  ytdAccrued: number;
  suggestedAmount: number;
  /** Số sẽ trích kỳ này (bằng `suggestedAmount` khi không gửi `citAmount`) */
  selectedAmount: number;
}

export interface ClosingCheck {
  code: ClosingCheckCode;
  level: ClosingCheckLevel;
  message: string;
  count: number | null;
  targetTab: ClosingCheckTarget | null;
}

export interface CogsCandidate {
  projectId: number | null;
  projectCode: string | null;
  projectName: string | null;
  projectStatus: string | null;
  completedDate: string | null;
  acceptanceSignedAt: string | null;
  wipBalance: number;
  wipDeductible: number;
  wipNonDeductible: number;
  revenueInPeriod: number;
  reason: CogsReason | null;
  suggestedAmount: number;
  selectedAmount: number;
}

export interface ClosingEntry {
  debitAccountId: number;
  debitAccountCode: string;
  debitAccountName: string;
  creditAccountId: number;
  creditAccountCode: string;
  creditAccountName: string;
  amount: number;
  projectId: number | null;
  projectCode: string | null;
  projectName: string | null;
  isTaxDeductible: boolean;
  description: string;
}

export interface ClosingStep {
  stepCode: ClosingStepCode;
  order: number;
  voucherType: Extract<VoucherType, 'closing_entry' | 'general_journal'>;
  postingDate: string;
  isApplicable: boolean;
  skipReason: string | null;
  totalAmount: number;
  entries: ClosingEntry[];
}

/** Kết quả kinh doanh rút gọn (kiểu B02) sau khi giả lập các bước kết chuyển */
export interface ClosingResultSummary {
  grossRevenue: number;
  revenueDeductions: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  financialIncome: number;
  financialExpense: number;
  sellingExpense: number;
  adminExpense: number;
  otherIncome: number;
  otherExpense: number;
  profitBeforeTax: number;
  citExpense: number;
  netProfitAfterTax: number;
}

/** TK loại 5-9 còn số dư sau khi giả lập kết chuyển (mong đợi rỗng) */
export interface ClosingResidualAccount {
  accountId: number;
  accountCode: string;
  accountName: string;
  balance: number;
}

export interface ClosingPeriodSummary {
  year: number;
  month: number;
  status: ClosingPeriodStatus;
  postedAt: string | null;
  postedByName: string | null;
  profitBeforeTax: number;
  citExpense: number;
  netProfitAfterTax: number;
  voucherCount: number;
  _can?: { void?: boolean };
}

export interface ClosingPeriodVoucher {
  /** null với phiếu kết chuyển kiểu cũ `KC-YYYY-MM` */
  stepCode: ClosingStepCode | null;
  voucherId: number;
  voucherNo: string;
  voucherType: Extract<VoucherType, 'closing_entry' | 'general_journal'>;
  postingDate: string;
  totalAmount: number;
  status: ClosingPeriodStatus;
}

export interface ClosingPeriodDetail extends ClosingPeriodSummary {
  vouchers: ClosingPeriodVoucher[];
}

export interface ClosingPeriodVoidRequest {
  reason: string;
}

export interface ClosingPreviewResponse {
  year: number;
  month: number;
  regime: AccountingRegime;
  periodStartDate: string;
  periodEndDate: string;
  isPeriodLocked: boolean;
  isTaxFiled: boolean;
  isFiscalYearStart: boolean;
  existingPeriod: ClosingPeriodSummary | null;
  checks: ClosingCheck[];
  cogsCandidates: CogsCandidate[];
  steps: ClosingStep[];
  summary: ClosingResultSummary;
  residualAccounts: ClosingResidualAccount[];
  citRatePercent: number;
  cit: ClosingCitInfo;
  accountingProfit: number;
  nonDeductibleExpenseTotal: number;
  nonDeductibleInventoryWipTotal: number;
  taxableIncome: number;
  estimatedCitAmount: number;
  taxSavingsLostEstimate: number;
}

export interface ClosingExecuteResponse {
  period: ClosingPeriodDetail;
  message: string;
}

// =========================================================================
// 6. LEDGERS, REPORTS & DASHBOARD
// =========================================================================
export interface CashbookQueryParams {
  fromDate?: string;
  toDate?: string;
}

export interface CashbookEntry {
  id: number;
  voucherId: number;
  voucherNo: string;
  voucherType: VoucherType;
  voucherDate: string;
  postingDate: string;
  description: string;
  partnerName: string | null;
  contraAccountCode: string | null;
  contraAccountName: string | null;
  receiptAmount: number;
  paymentAmount: number;
  runningBalance: number;
  isTaxDeductible: boolean;
  hasValidInvoice: boolean;
}

export interface CashbookReport {
  fromDate: string;
  toDate: string;
  openingBalance: number;
  totalReceipt: number;
  totalPayment: number;
  closingBalance: number;
  pendingDraftCount: number;
  pendingDraftAmount: number;
  items: CashbookEntry[];
}

export interface GeneralLedgerQueryParams {
  accountId?: number;
  accountCode?: string;
  fromDate: string;
  toDate: string;
  reportViewMode?: ReportViewMode;
  bankAccountId?: number;
  projectId?: number;
  partnerType?: PartnerType;
  customerId?: number;
  supplierId?: number;
  employeeId?: string;
}

export interface GeneralLedgerEntry {
  id: number;
  voucherId: number;
  voucherNo: string;
  voucherType: VoucherType;
  voucherDate: string;
  postingDate: string;
  accountId: number;
  accountCode: string;
  accountName: string;
  contraAccountId: number;
  contraAccountCode: string;
  contraAccountName: string;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
  isTaxDeductible: boolean;
  projectId: number | null;
  projectCode?: string | null;
  projectName?: string | null;
  partnerName?: string | null;
  costItemName?: string | null;
  description: string;
}

export interface GeneralLedgerReport {
  accountId: number | null;
  accountCode: string | null;
  accountName: string | null;
  fromDate: string;
  toDate: string;
  reportViewMode: ReportViewMode;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
  items: GeneralLedgerEntry[];
}

export interface TrialBalanceQueryParams {
  fromDate: string;
  toDate: string;
  includeZeroBalance?: boolean;
}

export interface TrialBalanceRow {
  accountId: number;
  accountCode: string;
  accountName: string;
  level: number;
  nature: AccountNature;
  category: AccountCategory;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface TrialBalanceReport {
  fromDate: string;
  toDate: string;
  rows: TrialBalanceRow[];
  totalOpeningDebit: number;
  totalOpeningCredit: number;
  totalPeriodDebit: number;
  totalPeriodCredit: number;
  totalClosingDebit: number;
  totalClosingCredit: number;
}

export interface ProjectPnlQueryParams {
  fromDate?: string;
  toDate?: string;
  reportViewMode?: ReportViewMode;
  projectId?: number;
}

export interface ProjectPnlRow {
  projectId: number;
  projectCode: string;
  projectName: string;
  customerName?: string | null;
  contractRevenue: number;
  directMaterialCost: number;
  directLaborCost: number;
  factoryOverheadCost: number;
  subcontractCost: number;
  otherExpenseCost: number;
  totalCost: number;
  recognizedCogs?: number;
  nonDeductibleCost: number;
  grossProfit: number;
  grossMarginPct: number;
  collectedAmount: number;
  receivableAmount: number;
  hasQuotation: boolean;
  /** null: chưa có báo giá (`hasQuotation=false`) hoặc không được xem giá vốn */
  estimatedBudgetCost: number | null;
  /** Lũy kế, không theo bộ lọc ngày; có thể âm */
  unpostedAccrualCost: number;
  /** Lũy kế; dương = còn trong dự toán */
  budgetVariance: number | null;
}

export interface ProjectPnlReport {
  fromDate: string | null;
  toDate: string | null;
  reportViewMode: ReportViewMode;
  rows: ProjectPnlRow[];
  totalRevenue: number;
  totalCost: number;
  totalGrossProfit: number;
}

export type ProjectPnlDrilldownMetric =
  | 'revenue'
  | 'direct_material'
  | 'direct_labor'
  | 'factory_overhead'
  | 'subcontract'
  | 'total_cost'
  | 'non_deductible_cost'
  | 'collected';

export type ProjectPnlDrilldownSourceKind = 'general_ledger' | 'payment_transaction';

export interface ProjectPnlDrilldownQueryParams {
  projectId: number;
  metric: ProjectPnlDrilldownMetric;
  fromDate?: string;
  toDate?: string;
  reportViewMode?: ReportViewMode;
}

export interface ProjectPnlDrilldownItem {
  id: number;
  sourceKind: ProjectPnlDrilldownSourceKind;
  entryDate: string;
  documentNo: string;
  description: string;
  amount: number;
  voucherId: number | null;
  voucherType: VoucherType | null;
  accountCode: string | null;
  accountName: string | null;
  contraAccountCode: string | null;
  contraAccountName: string | null;
  debitAmount: number;
  creditAmount: number;
  isTaxDeductible: boolean | null;
  costItemName: string | null;
  costBucket: string | null;
  partnerName: string | null;
  transactionType: string | null;
  paymentMethod: string | null;
  contractCode: string | null;
  bankReference: string | null;
}

export interface ProjectPnlDrilldownResponse {
  projectId: number;
  projectCode: string;
  projectName: string;
  customerName: string | null;
  metric: ProjectPnlDrilldownMetric;
  fromDate: string | null;
  toDate: string | null;
  reportViewMode: ReportViewMode;
  isCumulative: boolean;
  totalAmount: number;
  itemCount: number;
  items: ProjectPnlDrilldownItem[];
}

export interface CashflowQueryParams {
  fromDate: string;
  toDate: string;
  granularity?: 'day' | 'month';
}

export interface CashflowSeriesItem {
  periodKey: string;
  periodLabel: string;
  cashIn: number;
  cashOut: number;
  bankIn: number;
  bankOut: number;
  totalIn: number;
  totalOut: number;
  netCashflow: number;
  cumulativeBalance: number;
}

export interface CashflowReport {
  fromDate: string;
  toDate: string;
  granularity: 'day' | 'month';
  totalIn: number;
  totalOut: number;
  netCashflow: number;
  series: CashflowSeriesItem[];
}

export interface VatLedgerQueryParams {
  year: number;
  month?: number;
  quarter?: number;
}

export interface VatLedgerReport {
  year: number;
  month: number | null;
  quarter: number | null;
  inputInvoices: TaxInvoice[];
  outputInvoices: TaxInvoice[];
  totalInputTaxable: number;
  totalInputVat: number;
  deductibleInputVat: number;
  nonDeductibleInputVat: number;
  totalOutputTaxable: number;
  totalOutputVat: number;
  netVatPayable: number;
  vatCarriedForward: number;
}

export interface NonDeductibleQueryParams {
  fromDate: string;
  toDate: string;
}

export interface NonDeductibleReport {
  fromDate: string;
  toDate: string;
  totalNonDeductibleAmount: number;
  accountingProfit: number;
  nonDeductibleExpenseTotal: number;
  nonDeductibleInventoryWipTotal: number;
  taxableIncome: number;
  estimatedCitAmount: number;
  taxSavingsLostEstimate: number;
  items: VoucherSummary[];
}

export interface ArApAgingQueryParams {
  kind: 'receivable' | 'payable';
  asOfDate?: string;
  search?: string;
}

export interface ArApAgingItem {
  partnerType: PartnerType;
  partnerId: number;
  employeeId?: string | null;
  partnerCode?: string | null;
  partnerName: string;
  partnerPhone?: string | null;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
  currentAmount: number;
  overdue1To30: number;
  overdue31To60: number;
  overdue61To90: number;
  overdueOver90: number;
  /** Phải trả chưa có hạn; phải thu luôn 0 */
  noDueAmount: number;
}

export interface PayablesDueQueryParams {
  asOfDate?: string;
  weeks?: number;
  supplierId?: number;
}

export interface PayablesDueItem {
  supplierId: number;
  supplierName: string;
  invoiceId: number | null;
  invoiceNumber: string | null;
  voucherId: number | null;
  voucherNo: string | null;
  dueDate: string;
  daysOverdue: number;
  amount: number;
}

export interface PayablesDueReport {
  asOfDate: string;
  overdueAmount: number;
  noDueAmount: number;
  items: PayablesDueItem[];
}

export interface ArApAgingReport {
  asOfDate: string;
  kind: 'receivable' | 'payable';
  totalBalance: number;
  items: ArApAgingItem[];
}

export interface FinanceDashboardQueryParams {
  fromDate?: string;
  toDate?: string;
}

export interface DashboardBankAccountSummaryItem {
  id: number;
  code: string;
  bankName: string;
  accountNumber: string;
  bookBalance: number;
}

export interface FinanceDashboard {
  cashBalance: number;
  totalBankBalance: number;
  totalLiquidFunds: number;
  bankAccountsSummary: DashboardBankAccountSummaryItem[];
  pendingCashDraftCount: number;
  pendingCashDraftAmount: number;
  revenueTotal: number;
  expenseTotal: number;
  taxDeductibleExpenseTotal: number;
  accountingProfit: number;
  nonDeductibleExpenseTotal: number;
  nonDeductibleInventoryWipTotal: number;
  taxableIncome: number;
  estimatedCitAmount: number;
  taxSavingsLostEstimate: number;
  totalReceivable: number;
  totalPayable: number;
  pendingPostCount: number;
  pendingSourceQueueCount: number;
  nonCashWarningCount: number;
  recentVouchers: VoucherSummary[];
  cashflowSeries: CashflowSeriesItem[];
}

// =========================================================================
// 7. BATCH 1A CONTROLS, AUDIT LOGS, CASH COUNT & OVERHEAD ALLOCATION
// =========================================================================
/** Ô chọn nhân viên trong chứng từ: chỉ id và tên, không cần quyền xem nhân sự */
export interface FinanceEmployeeLookup {
  id: string;
  fullName: string;
}

export interface FinanceAuditLog {
  id: number;
  entityType: string;
  entityId: string;
  action: string;
  reason: string;
  actorId?: string | null;
  actorName?: string | null;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  createdAt: string;
}

export interface FinanceAuditLogQueryParams {
  entityType?: string;
  entityId?: string;
  action?: string;
  search?: string;
  offset?: number;
  limit?: number;
}

export interface VoucherUnpostPayload {
  reason: string;
}

export interface VoucherInternalApprovePayload {
  approvalNote?: string | null;
}

export interface CashCountDenominationItem {
  denomination: number;
  quantity: number;
  subtotal: number;
}

export interface CashCountMinute {
  id: number;
  minuteNo: string;
  countDate: string;
  bookBalance: number;
  actualBalance: number;
  differenceAmount: number;
  differenceReason?: string | null;
  denominationBreakdown: CashCountDenominationItem[];
  cashierId?: string | null;
  cashierName?: string | null;
  accountantId?: string | null;
  accountantName?: string | null;
  witnessName?: string | null;
  status: CashCountStatus;
  confirmedAt?: string | null;
  confirmedById?: string | null;
  confirmedByName?: string | null;
  adjustmentVoucherId?: number | null;
  adjustmentVoucherNo?: string | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CashCountMinuteCreate {
  countDate: string;
  denominationBreakdown: CashCountDenominationItem[];
  differenceReason?: string | null;
  cashierId?: string | null;
  accountantId?: string | null;
  witnessName?: string | null;
}

export interface CashCountQueryParams {
  status?: CashCountStatus;
  fromDate?: string;
  toDate?: string;
  search?: string;
  offset?: number;
  limit?: number;
}

export interface CashCountVoidPayload {
  reason: string;
}

export interface FiscalYearConfig {
  id: number;
  fiscalYear: number;
  overheadAllocationBasis: OverheadAllocationBasis;
  basisChangedMidYear: boolean;
  basisChangeDisclosure?: string | null;
  priorYearRevenue?: number | null;
  citRatePercent: number;
  lossCarryforwardAmount: number;
  openingVatCredit22?: number;
  overheadRules: OverheadRule[];
  excludedProjectStatuses: string[];
  /** Giá trị 621 + 622 của một tháng hoạt động bình thường; `null` = tắt */
  normalCapacityBaseMonthly: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface FiscalYearConfigUpdate {
  overheadAllocationBasis?: OverheadAllocationBasis;
  priorYearRevenue?: number | null;
  citRatePercent?: number;
  lossCarryforwardAmount?: number;
  openingVatCredit22?: number;
  /** Có gửi = thay toàn bộ quy tắc của năm; `[]` = xóa hết; không gửi = giữ nguyên */
  overheadRules?: OverheadRule[];
  excludedProjectStatuses?: string[];
  /** Không gửi = giữ nguyên; `null` = tắt; > 0 = đặt */
  normalCapacityBaseMonthly?: number | null;
  reason?: string | null;
}

export interface OverheadAllocationProjectShare {
  projectId: number;
  projectCode: string;
  projectName: string;
  baseAmount: number;
  ratioPercent: number;
  allocatedDeductible: number;
  allocatedNonDeductible: number;
  projectStatus?: string | null;
  isManual?: boolean;
  adjustmentNote?: string | null;
}

export interface OverheadAllocationPreview extends OverheadCapacityFigures {
  year: number;
  month: number;
  accountingRegime: AccountingRegime;
  allocationBasis: OverheadAllocationBasis;
  basisChangedMidYear: boolean;
  basisChangeDisclosure?: string | null;
  totalPoolDeductible: number;
  totalPoolNonDeductible: number;
  totalBaseAmount: number;
  unallocatedToCogsDeductible: number;
  unallocatedToCogsNonDeductible: number;
  isIdleCapacityToCogs: boolean;
  alreadyAllocatedRunId?: number | null;
  alreadyAllocatedVoucherNo?: string | null;
  /** Đã phân bổ ở các lần chạy còn hiệu lực trong kỳ (nhóm được trừ / loại trừ B4) */
  alreadyAllocatedDeductible?: number | null;
  alreadyAllocatedNonDeductible?: number | null;
  poolByAccount?: OverheadPoolAccountLine[] | null;
  warnings?: OverheadWarning[] | null;
  /** Quy tắc theo nhóm TK đã dùng; null = tiêu thức mặc định cả năm */
  appliedRules?: OverheadRule[] | null;
  shares: OverheadAllocationProjectShare[];
  mode: OverheadAllocationMode;
  canExecute: boolean;
  /** Mã lỗi khiến không chạy được; `blockedMessage` là câu dự phòng của máy chủ */
  blockedReason: string | null;
  blockedMessage: string | null;
}

export interface OverheadAllocationRun extends OverheadCapacityFigures {
  id: number;
  /** Lần phân bổ trong kỳ: 1 là lần đầu, lớn hơn 1 là bổ sung */
  runNo: number;
  fiscalYear: number;
  periodMonth: number;
  accountingRegime: AccountingRegime;
  allocationBasis: OverheadAllocationBasis;
  voucherId?: number | null;
  voucherNo?: string | null;
  totalPoolDeductible: number;
  totalPoolNonDeductible: number;
  unallocatedToCogsAmount: number;
  status: string;
  allocationDetails: OverheadAllocationProjectShare[];
  poolByAccount?: OverheadPoolAccountLine[] | null;
  warnings?: OverheadWarning[] | null;
  adjustments?: OverheadProjectAdjustment[] | null;
  appliedRules?: OverheadRule[] | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OverheadAllocationExecutePayload {
  year: number;
  month: number;
  postingDate?: string | null;
  description?: string | null;
  projectAdjustments?: OverheadProjectAdjustment[] | null;
  mode?: OverheadAllocationMode;
}

// =========================================================================
// 8. PHASE 1 STATUTORY FOUNDATION (PIT WITHHOLDING & COMPARATIVE BASELINES)
// =========================================================================
export type PitContractCategory =
  | 'resident_gte_3m'
  | 'resident_lt_3m_or_non_contract'
  | 'non_resident';

export type PitEntryStatus = 'draft_needs_payroll_reconcile' | 'verified';

export interface PitEntry {
  id?: number;
  taxYear: number;
  periodType: FilingFrequency;
  periodIndex: number;
  employeeId?: string | null;
  employeeName?: string | null;
  fullName: string;
  taxCode?: string | null;
  idNumber?: string | null;
  contractCategory: PitContractCategory;
  isTaxDeducted: boolean;
  grossTaxableIncome: number;
  personalDeduction: number;
  dependentCount: number;
  dependentDeduction: number;
  insuranceDeduction: number;
  otherDeduction: number;
  assessableIncome: number;
  withheldPitAmount: number;
  sourceVoucherIds?: number[];
  status: PitEntryStatus;
  note?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PitEntryInput {
  employeeId?: string | null;
  fullName: string;
  taxCode?: string | null;
  idNumber?: string | null;
  contractCategory: PitContractCategory;
  isTaxDeducted?: boolean;
  grossTaxableIncome: number;
  personalDeduction?: number;
  dependentCount?: number;
  dependentDeduction?: number;
  insuranceDeduction?: number;
  otherDeduction?: number;
  assessableIncome?: number;
  withheldPitAmount: number;
  sourceVoucherIds?: number[];
  status?: PitEntryStatus;
  note?: string | null;
}

export interface PitLedgerSummary {
  taxYear: number;
  periodType: FilingFrequency;
  periodIndex: number;
  items: PitEntry[];
  totalGrossIncome: number;
  totalWithheldPit: number;
  gl334Total: number;
  gl3335Total: number;
  isMatchedWithGl: boolean;
}

export type ComparativeBaselineFormCode = 'B01_DN' | 'B02_DN' | 'B03_DN';

export interface ComparativeBaselineItem {
  id?: number;
  fiscalYear?: number;
  formCode?: ComparativeBaselineFormCode;
  indicatorCode: string;
  amount: number;
  note?: string | null;
  updatedAt?: string;
}

export interface ComparativeBaselineResponse {
  fiscalYear: number;
  formCode?: ComparativeBaselineFormCode | null;
  items: ComparativeBaselineItem[];
}

// =========================================================================
// 9. PHASE 2 STATUTORY FILINGS, FORM CONFIGS & RECONCILIATION
// =========================================================================
export type StatutoryFormCode =
  | '01_GTGT'
  | '05_KK_TNCN'
  | 'B01_DN'
  | 'B02_DN'
  | 'B03_DN'
  | 'B09_DN'
  | 'CDTK'
  | '03_TNDN';

export type StatutoryPeriodType = 'month' | 'quarter' | 'annual';

export type StatutoryFilingStatus =
  | 'not_started'
  | 'draft'
  | 'reconciled'
  | 'approved'
  | 'exported'
  | 'stale'
  | 'filed';

export type DeclarationKind = 'initial' | 'supplemental';

export type ReconciliationStatus = 'passed' | 'failed' | 'pending';

export interface StatutoryFormConfig {
  id: number;
  formCode: StatutoryFormCode;
  formName: string;
  circularCode: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  targetHtkkVersion: string;
  excelExportEnabled: boolean;
  xmlExportEnabled: boolean;
  note?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatutoryFormConfigUpdate {
  circularCode?: string;
  targetHtkkVersion?: string;
  excelExportEnabled?: boolean;
  xmlExportEnabled?: boolean;
  note?: string | null;
}

export interface StatutoryIndicatorItem {
  code: string;
  label: string;
  value: number;
  /** Phần phần mềm tự cộng (ví dụ [37] từ hóa đơn trả hàng); `value` đã gồm số này */
  autoValue?: number;
  sourceKind: 'auto_computed' | 'manual_input';
  editable: boolean;
  hasDrilldown: boolean;
  note?: string | null;
  lineNo?: string | null;
  section?: string | null;
  priorValue?: number | null;
  isBold?: boolean;
  formulaNote?: string | null;
  openingDebit?: number | null;
  openingCredit?: number | null;
  periodDebit?: number | null;
  periodCredit?: number | null;
  closingDebit?: number | null;
  closingCredit?: number | null;
}

export interface StatutoryReconciliationCheck {
  gateCode: string;
  title: string;
  status: ReconciliationStatus;
  expectedValue: number;
  actualValue: number;
  difference: number;
  message?: string | null;
  jumpTab?: string | null;
  jumpTarget?: string | null;
}

export interface StatutorySourceRef {
  sourceKind: string;
  id: number;
  documentNo: string;
  entryDate: string;
  description: string;
  amount: number;
  voucherId?: number | null;
  partnerName?: string | null;
}

export interface StatutoryFiling {
  id: number;
  formCode: StatutoryFormCode;
  circularCode: string;
  targetHtkkVersion: string;
  accountingRegime: AccountingRegime;
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  declarationKind: DeclarationKind;
  supplementalSeq: number;
  parentFilingId?: number | null;
  status: StatutoryFilingStatus;
  indicators: StatutoryIndicatorItem[];
  manualOverrides: Record<string, number>;
  reconciliations: StatutoryReconciliationCheck[];
  hasDraftPitWarning?: boolean;
  ledgerWatermark?: string | null;
  exportSnapshotJson?: Record<string, unknown> | null;
  exportSha256?: string | null;
  taxFilingRef?: string | null;
  staleReason?: string | null;
  approvedById?: string | null;
  approvedByName?: string | null;
  approvedAt?: string | null;
  exportedById?: string | null;
  exportedByName?: string | null;
  exportedAt?: string | null;
  filedById?: string | null;
  filedByName?: string | null;
  filedAt?: string | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatutoryFilingComputeRequest {
  formCode: StatutoryFormCode;
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  declarationKind?: DeclarationKind;
  supplementalSeq?: number;
  manualOverrides?: Record<string, number>;
}

export interface StatutoryFilingMarkFiledRequest {
  taxFilingRef?: string | null;
  note?: string | null;
  confirmUnmatchedPurchases?: boolean;
  confirmInventoryMismatch?: boolean;
}

export interface StatutoryPeriodChecklistItem {
  formCode: StatutoryFormCode;
  formName: string;
  circularCode: string;
  targetHtkkVersion: string;
  deadlineDate?: string | null;
  status: StatutoryFilingStatus;
  excelExportEnabled: boolean;
  xmlExportEnabled: boolean;
  reconciledOk: boolean;
  filingId?: number | null;
  isStale: boolean;
  staleReason?: string | null;
  exportSha256?: string | null;
}

export interface StatutoryPeriodOverview {
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  accountingRegime: AccountingRegime;
  vatFilingFrequency?: FilingFrequency;
  pitFilingFrequency?: FilingFrequency;
  configs: StatutoryFormConfig[];
  checklist: StatutoryPeriodChecklistItem[];
  unreconciledCount: number;
  staleCount: number;
}

export interface VoucherStatutoryImpactItem {
  filingId: number;
  formCode: StatutoryFormCode;
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  status: StatutoryFilingStatus;
  circularCode: string;
  indicatorCodes?: string[];
}

export interface TaxInvoiceWarningSummary {
  missingIndicatorCount: number;
  unlinkedCount: number;
  totalAffected: number;
  message?: string | null;
}

// =========================================================================
// 10. PHASE 4 HTKK XML EXPORT & SUPPLEMENTAL DECLARATIONS (01/KHBS)
// =========================================================================
export interface StatutorySupplementalCreatePayload {
  formCode: StatutoryFormCode;
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  note?: string | null;
}

export interface StatutorySupplementalDiffItem {
  code: string;
  label: string;
  declaredValue: number;
  adjustedValue: number;
  difference: number;
  note?: string | null;
}

export interface StatutorySupplementalDiffResponse {
  filingId: number;
  parentFilingId: number;
  formCode: StatutoryFormCode;
  supplementalSeq: number;
  items: StatutorySupplementalDiffItem[];
}

export interface StatutoryXmlExportResponse {
  filingId: number;
  formCode: StatutoryFormCode;
  circularCode: string;
  targetHtkkVersion: string;
  filename: string;
  sha256: string;
  xmlContent: string;
}
