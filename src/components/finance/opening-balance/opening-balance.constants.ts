import type { Account, MaturityTerm, OpeningBalanceEntry } from '@/types';

export interface OpeningDraftRow {
  rowKey: string;
  accountId: number;
  accountCode: string;
  accountName: string;
  debitBalance: number;
  creditBalance: number;
  bankAccountId: number | null;
  customerId: number | null;
  supplierId: number | null;
  employeeId: string | null;
  projectId: number | null;
  maturityTerm: MaturityTerm | null;
  note: string;
}

let obRowKeyCounter = 0;
export const nextOpeningRowKey = (): string => `ob-${++obRowKeyCounter}`;

/** Chuỗi đại diện cho nội dung bảng, để biết còn thay đổi chưa lưu hay không (`rowKey` chỉ là khóa hiển thị) */
export const serializeOpeningRows = (rows: OpeningDraftRow[]): string =>
  JSON.stringify(rows.map((row) => ({ ...row, rowKey: undefined })));

export function buildInitialOpeningRows(
  initialEntries: OpeningBalanceEntry[],
  postableBsAccounts: Account[],
): OpeningDraftRow[] {
  const existingRows: OpeningDraftRow[] = initialEntries.map((entry) => ({
    rowKey: nextOpeningRowKey(),
    accountId: entry.accountId,
    accountCode: entry.accountCode,
    accountName: entry.accountName,
    debitBalance: entry.debitBalance,
    creditBalance: entry.creditBalance,
    bankAccountId: entry.bankAccountId ?? null,
    customerId: entry.customerId ?? null,
    supplierId: entry.supplierId ?? null,
    employeeId: entry.employeeId ?? null,
    projectId: entry.projectId ?? null,
    maturityTerm: entry.maturityTerm ?? null,
    note: entry.note || '',
  }));

  const existingIds = new Set(existingRows.map((r) => r.accountId));
  const missingSeeded: OpeningDraftRow[] = postableBsAccounts
    .filter((a) => !existingIds.has(a.id))
    .slice(0, 20)
    .map((a) => ({
      rowKey: nextOpeningRowKey(),
      accountId: a.id,
      accountCode: a.accountCode,
      accountName: a.name,
      debitBalance: 0,
      creditBalance: 0,
      bankAccountId: null,
      customerId: null,
      supplierId: null,
      employeeId: null,
      projectId: null,
      maturityTerm: null,
      note: '',
    }));

  return [...existingRows, ...missingSeeded].sort((a, b) =>
    a.accountCode.localeCompare(b.accountCode),
  );
}
