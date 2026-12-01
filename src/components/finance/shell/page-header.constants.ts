import type { VoucherEditorMode } from '@/components/finance/voucher-editor';
import type { VoucherType } from '@/types';

export type FinanceCreateVoucherType = Extract<
  VoucherType,
  'cash_receipt' | 'cash_payment' | 'general_journal'
>;

export const FINANCE_CREATE_ACTION_MAP: Record<
  FinanceCreateVoucherType,
  { label: string; mode: VoucherEditorMode; variant: 'primary' | 'outline' }
> = {
  cash_receipt: { label: 'Phiếu Thu', mode: 'workshop', variant: 'outline' },
  cash_payment: { label: 'Phiếu Chi', mode: 'workshop', variant: 'outline' },
  general_journal: { label: 'Chứng từ Kế toán', mode: 'accountant', variant: 'primary' },
};
