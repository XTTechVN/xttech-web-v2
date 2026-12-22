import { REPLACEMENT_ERROR_MAP, REPLACEMENT_ISSUE_MAP } from '@/config';
import { COMBO_APPLY_FOR_OPTIONS, type ReplacementIssue } from '@/types';
import { formatCurrency, getErrorCode, getErrorMessage } from '@/utils';

export const formatDateTime = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleString('vi-VN') : '');

/** Chênh lệch có dấu: +12.000 VND / −5.000 VND */
export const formatDelta = (value: number): string => {
  if (value === 0) return formatCurrency(0);
  return `${value > 0 ? '+' : '−'}${formatCurrency(Math.abs(value))}`;
};

export const applyForLabel = (code: string): string => COMBO_APPLY_FOR_OPTIONS.find((o) => o.value === code)?.label ?? code;

export const issueLabel = (issue: ReplacementIssue): string => REPLACEMENT_ISSUE_MAP[issue.code] ?? issue.message;

/** Ưu tiên câu ngắn theo mã lỗi; mã khác thì dùng câu server trả */
export const replacementErrorMessage = (err: unknown, fallback: string): string => {
  const code = getErrorCode(err);
  return (code && REPLACEMENT_ERROR_MAP[code]) || getErrorMessage(err, fallback);
};
