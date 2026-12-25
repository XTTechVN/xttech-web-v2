// --- Đối chiếu sao kê ngân hàng ---
import type { VoucherStatus } from './finance';

export type BankStatementLineStatus = 'unmatched' | 'pending' | 'matched' | 'ignored';
export type BankStatementDirection = 'in' | 'out';
export type BankStatementMappingSource = 'saved' | 'guessed' | 'request';
export type BankStatementBlockedReason = 'missing_bank_account';

/** headerRow tính từ 1; các cột tính từ 0 */
export interface BankStatementMapping {
  headerRow: number;
  date: number | null;
  description: number | null;
  amount: number | null;
  debit: number | null;
  credit: number | null;
  balance: number | null;
  reference: number | null;
  invertSign: boolean;
}

export interface BankStatementFilePayload {
  bankAccountId: number;
  sheetName?: string;
  mapping?: BankStatementMapping;
}

export interface BankStatementPreviewRow {
  rowNo: number;
  txnDate: string | null;
  amount: number | null;
  description: string;
  bankReference: string | null;
  balanceAfter: number | null;
  isDuplicate: boolean;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface BankStatementPreview {
  sheets: string[];
  sheetName: string;
  headerRow: number | null;
  headers: string[];
  rawRows: string[][];
  mapping: BankStatementMapping | null;
  mappingSource: BankStatementMappingSource | null;
  rows: BankStatementPreviewRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  skippedCount: number;
  skippedRowNos: number[];
  totalIn: number;
  totalOut: number;
  fromDate: string | null;
  toDate: string | null;
  warnings: Array<{ code: string; message: string }>;
}

export interface BankStatementImportResult {
  importId: number;
  importedCount: number;
  skippedCount: number;
}

export interface BankStatementImport {
  id: number;
  fileName: string;
  rowCount: number;
  createdAt: string;
  createdByName: string | null;
  matchedCount: number;
}

export interface BankStatementMatch {
  voucherId: number;
  voucherNo: string;
  voucherStatus: VoucherStatus;
  direction: BankStatementDirection;
  amount: number;
  isValid: boolean;
}

export interface BankStatementLine {
  id: number;
  txnDate: string;
  amount: number;
  description: string;
  bankReference: string | null;
  balanceAfter: number | null;
  status: BankStatementLineStatus;
  ignoredReason: string | null;
  matches: BankStatementMatch[];
}

export interface BankStatementCandidate {
  voucherId: number;
  voucherNo: string;
  voucherStatus: VoucherStatus;
  postingDate: string;
  direction: BankStatementDirection;
  amount: number;
  remainingAmount: number;
  partnerName: string | null;
  description: string | null;
  selectable: boolean;
  blockedReason: BankStatementBlockedReason | null;
}

export interface BankStatementMatchInput {
  voucherId: number;
  direction: BankStatementDirection;
  /** null: lấy hết phần còn lại của chứng từ */
  amount: number | null;
}

export interface BankStatementLineParams {
  bankAccountId: number;
  fromDate?: string;
  toDate?: string;
  status?: BankStatementLineStatus;
  search?: string;
  offset?: number;
  limit?: number;
}

export interface BankStatementCandidateParams {
  days?: number;
  search?: string;
  offset?: number;
  limit?: number;
}

export interface BankStatementBucket {
  amount: number;
  count: number;
}

export interface BankStatementSummaryParams {
  bankAccountId: number;
  asOfDate: string;
  bankBalance?: number;
}

export interface BankStatementSummary {
  startDate: string | null;
  openingBookBalance: number;
  openingBankBalance: number | null;
  openingDifference: number | null;
  bookBalance: number;
  bankBalance: number | null;
  bankBalanceSource: 'file' | 'manual' | null;
  difference: number | null;
  bankInNotInBook: BankStatementBucket;
  bankOutNotInBook: BankStatementBucket;
  bookOutNotInBank: BankStatementBucket;
  bookInNotInBank: BankStatementBucket;
  ignoredAmount: number;
  ignoredCount: number;
  matchedBeforeStartAmount: number;
  unexplainedAmount: number | null;
}
