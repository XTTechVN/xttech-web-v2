import { Link2, RefreshCw, Send } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FilterGroup } from '@/components-remake';
import type { VoucherType } from '@/types';
import { VOUCHER_STATUS_OPTIONS, VOUCHER_TYPE_MAP } from '@/config/finance';

export type BankSubTabKey = 'vouchers' | 'ledger' | 'statement';

export const BANK_SUB_TABS: Array<{ value: BankSubTabKey; label: string }> = [
  { value: 'vouchers', label: 'Báo Có / Ủy nhiệm chi' },
  { value: 'ledger', label: 'Sổ Tiền Gửi Ngân Hàng' },
  { value: 'statement', label: 'Đối chiếu sao kê' },
];

const BANK_TYPE_FILTER_OPTIONS: Array<{ value: VoucherType; label: string }> = [
  { value: 'bank_receipt', label: VOUCHER_TYPE_MAP.bank_receipt.shortLabel || 'Báo Có NH' },
  { value: 'bank_payment', label: VOUCHER_TYPE_MAP.bank_payment.shortLabel || 'Ủy nhiệm chi' },
];

const BANK_INVOICE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'true', label: 'Có Hóa đơn GTGT' },
  { value: 'false', label: 'Không có Hóa đơn' },
];

const BANK_TAX_DEDUCTIBLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'true', label: 'Được trừ thuế' },
  { value: 'false', label: 'Không được trừ (B4)' },
];

/** Nhóm lọc đứng trước ô "TK Ngân hàng" (ô này có lựa chọn lấy từ API nên dựng trong panel) */
export const BANK_TYPE_FILTER_GROUP: FilterGroup = {
  key: 'type',
  label: 'Loại giao dịch',
  options: BANK_TYPE_FILTER_OPTIONS,
};

export const BANK_VOUCHER_TRAILING_FILTER_GROUPS: FilterGroup[] = [
  { key: 'status', label: 'Trạng thái', options: VOUCHER_STATUS_OPTIONS },
  { key: 'invoice', label: 'Hóa đơn GTGT', options: BANK_INVOICE_FILTER_OPTIONS },
  { key: 'deductible', label: 'Thuế (B4)', options: BANK_TAX_DEDUCTIBLE_OPTIONS },
];

export const JETPAY_ACTIONS: Array<{
  id: string;
  label: string;
  modalTitle: string;
  icon: LucideIcon;
}> = [
  {
    id: 'connect',
    label: 'Kết nối ngân hàng',
    modalTitle: 'Kết nối ngân hàng Open Banking (JetPay)',
    icon: Link2,
  },
  {
    id: 'sync',
    label: 'Đồng bộ sao kê',
    modalTitle: 'Đồng bộ sao kê tự động (JetPay)',
    icon: RefreshCw,
  },
  {
    id: 'transfer',
    label: 'Chuyển tiền trực tuyến',
    modalTitle: 'Chuyển tiền trực tuyến & Ký UNC (JetPay)',
    icon: Send,
  },
];
