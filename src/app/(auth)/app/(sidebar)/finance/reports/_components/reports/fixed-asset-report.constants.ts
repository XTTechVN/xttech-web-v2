export type FixedAssetReportTabKey = 'register' | 'depreciation' | 'reconcile';

export const FIXED_ASSET_REPORT_TABS: Array<{ value: FixedAssetReportTabKey; label: string }> = [
  { value: 'register', label: 'Sổ TSCĐ' },
  { value: 'depreciation', label: 'Bảng tính khấu hao' },
  { value: 'reconcile', label: 'Đối soát sổ cái' },
];
