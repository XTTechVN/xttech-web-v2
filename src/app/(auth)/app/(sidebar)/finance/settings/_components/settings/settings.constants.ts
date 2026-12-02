import type { FilterGroup } from '@/components-remake';
import {
  ACCOUNT_CATEGORY_OPTIONS,
  ACCOUNTING_REGIME_OPTIONS,
  COST_FLOW_TYPE_OPTIONS,
  COST_GROUP_OPTIONS,
  FINANCE_AUDIT_ACTION_OPTIONS,
  FINANCE_AUDIT_ENTITY_OPTIONS,
  VOUCHER_TYPE_OPTIONS,
} from '@/config/finance';
import type { Account } from '@/types';

export type SettingsSubTabKey =
  | 'regime'
  | 'taxpayer_profile'
  | 'fiscal_years'
  | 'coa'
  | 'templates'
  | 'funds_banks'
  | 'cost_items'
  | 'fixed_assets'
  | 'audit_logs';

export const SETTINGS_SUBTABS: Array<{ value: SettingsSubTabKey; label: string }> = [
  { value: 'regime', label: 'Chế độ Kế toán & Kiểm soát' },
  { value: 'taxpayer_profile', label: 'Hồ sơ Người nộp thuế' },
  { value: 'fiscal_years', label: 'Cấu hình Năm & Tiêu thức 627' },
  { value: 'coa', label: 'Hệ thống Tài khoản (Cây TK)' },
  { value: 'templates', label: 'Mẫu Định khoản Nhanh' },
  { value: 'funds_banks', label: 'Quỹ TK 1111 & Ngân hàng' },
  { value: 'cost_items', label: 'Khoản mục Chi phí' },
  { value: 'fixed_assets', label: 'Tài sản cố định' },
  { value: 'audit_logs', label: 'Nhật ký Kiểm toán (Audit Log)' },
];

/** Tab chỉ cần quyền khai báo TSCĐ (`finance_asset:manage`); các tab còn lại cần `finance_setting:manage` */
export const SETTINGS_ASSET_TAB: SettingsSubTabKey = 'fixed_assets';

/** Bộ lọc của cây tài khoản; khóa `category` / `postable` / `active` */
export const COA_FILTER_GROUPS: FilterGroup[] = [
  { key: 'category', label: 'Phân loại', options: ACCOUNT_CATEGORY_OPTIONS },
  {
    key: 'postable',
    label: 'Hạch toán',
    side: false,
    options: [
      { value: 'true', label: 'TK Chi tiết (Hạch toán được)' },
      { value: 'false', label: 'TK Tổng hợp (Nhóm cha)' },
    ],
  },
  {
    key: 'active',
    label: 'Trạng thái',
    side: false,
    options: [
      { value: 'true', label: 'Đang sử dụng' },
      { value: 'false', label: 'Ngừng theo dõi' },
    ],
  },
];

/** Bộ lọc của mẫu định khoản; khóa `voucherType` / `regime` / `workshop` */
export const TEMPLATE_FILTER_GROUPS: FilterGroup[] = [
  { key: 'voucherType', label: 'Loại CT', options: VOUCHER_TYPE_OPTIONS },
  { key: 'regime', label: 'Chế độ', side: false, options: ACCOUNTING_REGIME_OPTIONS },
  {
    key: 'workshop',
    label: 'Chế độ Xưởng',
    side: false,
    options: [
      { value: 'true', label: 'Hiện ở Chế độ Xưởng (Nhanh)' },
      { value: 'false', label: 'Chỉ Chế độ Kế toán' },
    ],
  },
];

/** Bộ lọc của khoản mục chi phí; khóa `flow` / `group` */
export const COST_ITEM_FILTER_GROUPS: FilterGroup[] = [
  { key: 'flow', label: 'Loại dòng', side: false, options: COST_FLOW_TYPE_OPTIONS },
  { key: 'group', label: 'Nhóm khoản mục', options: COST_GROUP_OPTIONS },
];

/** Bộ lọc của nhật ký kiểm toán; khóa `entityType` / `action` */
export const AUDIT_LOG_FILTER_GROUPS: FilterGroup[] = [
  { key: 'entityType', label: 'Đối tượng', options: FINANCE_AUDIT_ENTITY_OPTIONS },
  { key: 'action', label: 'Hành động', options: FINANCE_AUDIT_ACTION_OPTIONS },
];

export const TEMPLATE_INVOICE_DEFAULT_MAP: Record<
  'true' | 'false',
  { label: string; variant: 'success' | 'warning' }
> = {
  true: { label: 'Có HĐ GTGT', variant: 'success' },
  false: { label: 'Không HĐ (627/642 — B4)', variant: 'warning' },
};

export function formatAccountTrackFlags(acc: Account): string[] {
  const tags: string[] = [];
  if (acc.trackCustomer) tags.push('KH');
  if (acc.trackSupplier) tags.push('NCC');
  if (acc.trackEmployee) tags.push('NV');
  if (acc.trackProject) tags.push('CT');
  if (acc.trackCostItem) tags.push('KM');
  if (acc.trackBankAccount) tags.push('NH');
  if (acc.trackItem) tags.push('VT');
  return tags;
}
