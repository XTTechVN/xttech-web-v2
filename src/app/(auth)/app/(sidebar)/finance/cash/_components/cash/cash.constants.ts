import type { FilterGroup } from '@/components-remake';
import type { VoucherType } from '@/types';
import { CASH_COUNT_STATUS_OPTIONS, VOUCHER_STATUS_OPTIONS, VOUCHER_TYPE_MAP } from '@/config/finance';

export type CashSubTabKey = 'vouchers' | 'cashbook' | 'cash_counts';

export const CASH_SUB_TABS: Array<{ value: CashSubTabKey; label: string }> = [
  { value: 'vouchers', label: 'Phiếu Thu / Chi Tiền mặt' },
  { value: 'cashbook', label: 'Sổ Quỹ Tiền Mặt (S07-DN)' },
  { value: 'cash_counts', label: 'Biên bản kiểm kê quỹ' },
];

const CASH_TYPE_FILTER_OPTIONS: Array<{ value: VoucherType; label: string }> = [
  { value: 'cash_receipt', label: VOUCHER_TYPE_MAP.cash_receipt.shortLabel || 'Phiếu thu' },
  { value: 'cash_payment', label: VOUCHER_TYPE_MAP.cash_payment.shortLabel || 'Phiếu chi' },
];

const CASH_INVOICE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'true', label: 'Có Hóa đơn GTGT' },
  { value: 'false', label: 'Không có Hóa đơn' },
];

const CASH_TAX_DEDUCTIBLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'true', label: 'Được trừ thuế' },
  { value: 'false', label: 'Không được trừ (B4)' },
];

export const CASH_VOUCHER_FILTER_GROUPS: FilterGroup[] = [
  { key: 'type', label: 'Loại phiếu', options: CASH_TYPE_FILTER_OPTIONS },
  { key: 'status', label: 'Trạng thái', options: VOUCHER_STATUS_OPTIONS },
  { key: 'invoice', label: 'Hóa đơn GTGT', options: CASH_INVOICE_FILTER_OPTIONS },
  { key: 'deductible', label: 'Thuế (B4)', options: CASH_TAX_DEDUCTIBLE_OPTIONS },
];

export const CASH_COUNT_FILTER_GROUPS: FilterGroup[] = [
  { key: 'status', label: 'Trạng thái', options: CASH_COUNT_STATUS_OPTIONS },
];
