export type DebtConfirmationKind = 'payable' | 'receivable';

export type DebtConfirmationRowKind = 'invoice' | 'goods_receipt' | 'payment' | 'other';

export interface DebtConfirmationRow {
  postingDate: string;
  documentNo: string;
  kind: DebtConfirmationRowKind;
  description: string;
  increaseAmount: number;
  decreaseAmount: number;
  balance: number;
  isUnbilled: boolean;
}

export interface DebtConfirmation {
  kind: DebtConfirmationKind;
  partnerId: number;
  partnerName: string;
  partnerTaxCode: string | null;
  partnerAddress: string | null;
  fromDate: string;
  toDate: string;
  openingBalance: number;
  totalIncrease: number;
  totalDecrease: number;
  closingBalance: number;
  unbilledAmount: number;
  rows: DebtConfirmationRow[];
}

export interface DebtConfirmationParams {
  kind: DebtConfirmationKind;
  partnerId: number;
  fromDate: string;
  toDate: string;
}
