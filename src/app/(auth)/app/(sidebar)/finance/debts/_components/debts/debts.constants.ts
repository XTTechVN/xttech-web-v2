import type { FilterGroup } from '@/components-remake';
import { SOURCE_TYPE_OPTIONS } from '@/config/finance';

export type ArApSubTabKey = 'source_queue' | 'settlement' | 'receivable' | 'payable' | 'advance';

export const SOURCE_QUEUE_FILTER_GROUPS: FilterGroup[] = [
  { key: 'sourceType', label: 'Nguồn chứng từ', options: SOURCE_TYPE_OPTIONS },
];

export interface ArApSubTabMeta {
  value: ArApSubTabKey;
  label: string;
  shortLabel: string;
  accountHint: string;
}

export const AR_AP_SUBTABS: ArApSubTabMeta[] = [
  {
    value: 'source_queue',
    label: 'Hàng chờ hạch toán (Bán tự động)',
    shortLabel: 'Hàng chờ',
    accountHint: 'HĐ Dự án / Kho / Kính',
  },
  {
    value: 'settlement',
    label: 'Đối chiếu hóa đơn',
    shortLabel: 'Đối chiếu hóa đơn',
    accountHint: 'TK 331 / 151',
  },
  {
    value: 'receivable',
    label: 'Phải thu Khách hàng (131)',
    shortLabel: 'Phải thu 131',
    accountHint: 'TK 131',
  },
  {
    value: 'payable',
    label: 'Phải trả Nhà cung cấp (331)',
    shortLabel: 'Phải trả 331',
    accountHint: 'TK 331',
  },
  {
    value: 'advance',
    label: 'Tạm ứng Nhân viên (141)',
    shortLabel: 'Tạm ứng 141',
    accountHint: 'TK 141',
  },
];

export const AR_AP_QUEUE_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'pending', label: 'Chờ hạch toán' },
  { value: 'all', label: 'Tất cả (Gồm đã import)' },
];

export const SUGGESTED_INVOICE_BADGE_MAP: Record<
  'true' | 'false',
  { label: string; variant: 'success' | 'warning' }
> = {
  true: { label: 'Có HĐ GTGT', variant: 'success' },
  false: { label: 'Không HĐ (627/642 — B4)', variant: 'warning' },
};

export type SettlementListKey = 'open' | 'draft' | 'posted';

export const SETTLEMENT_LIST_TABS: { value: SettlementListKey; label: string }[] = [
  { value: 'open', label: 'Chưa xong' },
  { value: 'draft', label: 'Chờ ghi sổ' },
  { value: 'posted', label: 'Đã xong' },
];

export type AgingAmountKey =
  | 'currentAmount'
  | 'overdue1To30'
  | 'overdue31To60'
  | 'overdue61To90'
  | 'overdueOver90'
  | 'noDueAmount';

export interface AgingBucket {
  key: AgingAmountKey;
  header: string;
  excelHeader: string;
  tone: string;
}

/** Cột tuổi nợ: phải thu tính theo ngày ghi sổ, phải trả tính theo hạn và thêm "Chưa có hạn" */
export const AGING_BUCKETS: Record<'receivable' | 'payable', AgingBucket[]> = {
  receivable: [
    { key: 'currentAmount', header: 'Trong hạn', excelHeader: 'Trong hạn', tone: '' },
    { key: 'overdue1To30', header: '1-30 ngày', excelHeader: 'Quá hạn 1-30 ngày', tone: 'text-amber-700' },
    { key: 'overdue31To60', header: '31-60 ngày', excelHeader: 'Quá hạn 31-60 ngày', tone: 'text-orange-700' },
    { key: 'overdue61To90', header: '61-90 ngày', excelHeader: 'Quá hạn 61-90 ngày', tone: 'text-rose-600' },
    { key: 'overdueOver90', header: '> 90 ngày', excelHeader: 'Quá hạn > 90 ngày', tone: 'font-semibold text-rose-700' },
  ],
  payable: [
    { key: 'currentAmount', header: 'Trong hạn', excelHeader: 'Trong hạn', tone: '' },
    { key: 'overdue1To30', header: 'Quá hạn 1-30', excelHeader: 'Quá hạn 1-30', tone: 'text-amber-700' },
    { key: 'overdue31To60', header: '31-60', excelHeader: '31-60', tone: 'text-orange-700' },
    { key: 'overdue61To90', header: '61-90', excelHeader: '61-90', tone: 'text-rose-600' },
    { key: 'overdueOver90', header: 'Trên 90', excelHeader: 'Trên 90', tone: 'font-semibold text-rose-700' },
    { key: 'noDueAmount', header: 'Chưa có hạn', excelHeader: 'Chưa có hạn', tone: 'text-slate-500' },
  ],
};

export const PAYABLE_AGING_NOTES = [
  'Tiền đã trả được trừ vào khoản đến hạn trước (ước tính, không phải ghép từng hóa đơn).',
  'Khoản chưa có hạn không được tính vào quá hạn, nhưng có thể đã trễ. Hãy khai số ngày được nợ để kiểm tra.',
];

export const PAYABLE_WEEK_OPTIONS: Array<{ value: string; label: string }> = [2, 4, 8, 12].map((n) => ({
  value: String(n),
  label: `${n} tuần tới`,
}));
