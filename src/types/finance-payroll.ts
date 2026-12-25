// --- Nhập bảng lương tổng hợp ---
import type { AccountingRegime, VoucherStatus } from './finance';
import type { SettlementIssue } from './finance-settlement';

export type PayrollGroup = 'direct' | 'workshop' | 'selling' | 'admin';

export interface PayrollPeriodInput {
  year: number;
  month: number;
  runNo: number;
}

export interface PayrollVoucherInput extends PayrollPeriodInput {
  postingDate: string;
}

export interface PayrollPreviewRow {
  rowNo: number;
  group: PayrollGroup | null;
  departmentName: string | null;
  projectCode: string | null;
  grossAmount: number;
  employerAmount: number;
  deductionAmount: number;
  netAmount: number;
  errors: SettlementIssue[];
}

export interface PayrollPreviewLine {
  description: string;
  debitAccountCode: string;
  creditAccountCode: string;
  amount: number;
  projectCode: string | null;
}

export interface PayrollPreview {
  accountingRegime: AccountingRegime;
  rows: PayrollPreviewRow[];
  lines: PayrollPreviewLine[];
  totals: {
    grossAmount: number;
    employerAmount: number;
    deductionAmount: number;
    netAmount: number;
    expenseAmount: number;
    voucherAmount: number;
  };
  warnings: SettlementIssue[];
  existingVoucher: { voucherId: number; voucherNo: string; status: VoucherStatus } | null;
}

export interface PayrollVoucherResult {
  voucherId: number;
  voucherNo: string;
}
