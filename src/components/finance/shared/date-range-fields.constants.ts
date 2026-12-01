import {
  getCurrentMonthDateRange,
  getCurrentYearDateRange,
  getPreviousMonthDateRange,
  type IsoDateRange,
} from '@/utils/finance';

export const DATE_RANGE_PRESETS: ReadonlyArray<{ label: string; getRange: () => IsoDateRange }> = [
  { label: 'Tháng này', getRange: getCurrentMonthDateRange },
  { label: 'Tháng trước', getRange: getPreviousMonthDateRange },
  { label: 'Năm nay', getRange: getCurrentYearDateRange },
];
