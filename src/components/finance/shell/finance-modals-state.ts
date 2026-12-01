import type { VoucherEditorMode } from '@/components/finance/voucher-editor';
import type { VoucherDetail, VoucherSummary, VoucherType } from '@/types';

export interface VoucherModalState {
  isOpen: boolean;
  voucherId?: number | null;
  initialData?: VoucherDetail | null;
  defaultMode?: VoucherEditorMode;
  defaultVoucherType?: VoucherType;
  defaultBankAccountId?: number | null;
  defaultHasValidInvoice?: boolean;
}

export interface FinanceModalsState {
  voucherForm: VoucherModalState;
  /** Đã mở form chứng từ ít nhất một lần: giữ mount để không mất hiệu ứng đóng */
  voucherFormMounted: boolean;
  detailVoucherId: number | null;
  voidVoucher: VoucherSummary | VoucherDetail | null;
  openingBalanceModal: {
    isOpen: boolean;
    mountKey: number;
  };
}

export const INITIAL_FINANCE_MODALS_STATE: FinanceModalsState = {
  voucherForm: { isOpen: false },
  voucherFormMounted: false,
  detailVoucherId: null,
  voidVoucher: null,
  openingBalanceModal: { isOpen: false, mountKey: 0 },
};
