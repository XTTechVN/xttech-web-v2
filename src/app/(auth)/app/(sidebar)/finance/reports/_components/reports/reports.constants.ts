import dayjs from 'dayjs';
import { REPORT_VIEW_MODE_MAP } from '@/config/finance';
import type { ReportViewMode } from '@/types';

export type ReportSubTabKey =
  | 'project_pnl'
  | 'trial_balance'
  | 'general_ledger'
  | 'cashflow'
  | 'fixed_assets';

export const REPORT_SUBTABS: Array<{ value: ReportSubTabKey; label: string }> = [
  { value: 'project_pnl', label: 'Lãi / Lỗ Công trình (Project P&L)' },
  { value: 'trial_balance', label: 'Bảng Cân đối Phát sinh (CĐPS)' },
  { value: 'general_ledger', label: 'Sổ Cái Tài khoản (S03b-DN)' },
  { value: 'cashflow', label: 'Lưu chuyển Dòng tiền (Cashflow)' },
  { value: 'fixed_assets', label: 'Tài sản cố định (Sổ, Khấu hao, Đối soát)' },
];

export type ReportPresetKey = 'month' | 'quarter' | 'year';

export const REPORT_PRESETS: Array<{ value: ReportPresetKey; label: string }> = [
  { value: 'month', label: 'Tháng này' },
  { value: 'quarter', label: 'Quý này' },
  { value: 'year', label: 'Năm nay' },
];

/** Khoảng ngày của nút chọn nhanh kỳ báo cáo (tháng, quý, năm hiện tại) */
export function getReportPresetRange(preset: ReportPresetKey): { fromDate: string; toDate: string } {
  const now = dayjs();
  if (preset === 'month') {
    return {
      fromDate: now.startOf('month').format('YYYY-MM-DD'),
      toDate: now.endOf('month').format('YYYY-MM-DD'),
    };
  }
  if (preset === 'quarter') {
    const qStartMonth = Math.floor(now.month() / 3) * 3;
    return {
      fromDate: now.month(qStartMonth).startOf('month').format('YYYY-MM-DD'),
      toDate: now.month(qStartMonth + 2).endOf('month').format('YYYY-MM-DD'),
    };
  }
  return {
    fromDate: now.startOf('year').format('YYYY-MM-DD'),
    toDate: now.endOf('year').format('YYYY-MM-DD'),
  };
}

export const REPORT_VIEW_MODE_SEGMENT_ITEMS: Array<{
  value: ReportViewMode;
  label: string;
  hint: string;
}> = [
  {
    value: 'all',
    label: REPORT_VIEW_MODE_MAP.all.label,
    hint: REPORT_VIEW_MODE_MAP.all.description || '',
  },
  {
    value: 'tax_deductible_only',
    label: REPORT_VIEW_MODE_MAP.tax_deductible_only.label,
    hint: REPORT_VIEW_MODE_MAP.tax_deductible_only.description || '',
  },
  {
    value: 'non_deductible_only',
    label: REPORT_VIEW_MODE_MAP.non_deductible_only.label,
    hint: REPORT_VIEW_MODE_MAP.non_deductible_only.description || '',
  },
];

export const CASHFLOW_GRANULARITY_OPTIONS: Array<{
  value: 'month' | 'day';
  label: string;
}> = [
  { value: 'month', label: 'Theo Tháng' },
  { value: 'day', label: 'Theo Ngày' },
];
