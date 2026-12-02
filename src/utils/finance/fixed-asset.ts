import dayjs from 'dayjs';
import {
  DECLINING_COEFFICIENT_TIERS,
  FIXED_ASSET_ERROR_PREFER_MAP,
  FIXED_ASSET_ISSUE_MAP,
} from '@/config/finance-fixed-asset';
import { getErrorMessage } from '@/utils/error';
import type {
  FixedAsset,
  FixedAssetAdjustPayload,
  FixedAssetIssue,
  FixedAssetScheduleDraft,
  FixedAssetScheduleRow,
} from '@/types';

const DATE_FORMAT = 'YYYY-MM-DD';

/** Số nguyên đồng, ngăn cách hàng nghìn kiểu Việt Nam; thiếu số liệu hiện dấu gạch */
export function formatAssetAmount(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return value.toLocaleString('vi-VN');
}

/** `2027-03-15` thành `15/03/2027` */
export function formatAssetDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.format('DD/MM/YYYY') : iso;
}

export function formatPeriod(year: number, month: number): string {
  return `${String(month).padStart(2, '0')}/${year}`;
}

/** Kỳ dạng `YYYY-MM` của backend thành `MM/YYYY` */
export function formatPeriodKey(key: string | null | undefined): string {
  if (!key) return '—';
  const [year, month] = key.split('-');
  return year && month ? `${month}/${year}` : key;
}

export function toPeriodKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Hệ số số dư giảm dần dự kiến theo thời gian sử dụng (tháng); chỉ để gợi ý trên form */
export function getDecliningCoefficient(usefulLifeMonths: number): number {
  const tier = DECLINING_COEFFICIENT_TIERS.find((t) => usefulLifeMonths <= t.maxMonths);
  return tier ? tier.coefficient : DECLINING_COEFFICIENT_TIERS[DECLINING_COEFFICIENT_TIERS.length - 1].coefficient;
}

/** Ngày 1 của tháng sau ngày cho trước: cách để khấu hao tròn tháng */
export function firstDayOfNextMonth(iso: string): string {
  const d = dayjs(iso);
  return d.isValid() ? d.add(1, 'month').startOf('month').format(DATE_FORMAT) : '';
}

export function lastDayOfMonth(year: number, month: number): string {
  return dayjs(new Date(year, month - 1, 1)).endOf('month').format(DATE_FORMAT);
}

export function isFirstDayOfMonth(iso: string): boolean {
  const d = dayjs(iso);
  return d.isValid() && d.date() === 1;
}

export function isLastDayOfMonth(iso: string): boolean {
  const d = dayjs(iso);
  return d.isValid() && d.date() === d.endOf('month').date();
}

/**
 * Gợi ý số tháng còn lại của tài sản có sẵn:
 * thời gian sử dụng trừ số tháng đã trích từ ngày bắt đầu đến ngày chốt số liệu
 */
export function suggestRemainingMonths(
  startDate: string,
  asOfDate: string,
  usefulLifeMonths: number,
): number | null {
  const start = dayjs(startDate);
  const asOf = dayjs(asOfDate);
  if (!start.isValid() || !asOf.isValid() || usefulLifeMonths <= 0) return null;
  const elapsed = asOf.startOf('month').diff(start.startOf('month'), 'month') + 1;
  return Math.max(0, usefulLifeMonths - Math.max(0, elapsed));
}

export interface ScheduleSummary {
  monthlyAmount: number;
  firstYearAmount: number;
  totalAmount: number;
  endPeriod: string | null;
  monthCount: number;
}

/** Mức tháng, mức 12 tháng đầu, tháng kết thúc của lịch khấu hao (rút từ danh sách dòng backend trả về) */
export function summarizeSchedule(
  rows: FixedAssetScheduleRow[],
  startsMidMonth = false,
): ScheduleSummary | null {
  if (rows.length === 0) return null;
  const typical = startsMidMonth && rows.length > 1 ? rows[1] : rows[0];
  const last = rows[rows.length - 1];
  return {
    monthlyAmount: typical.amount,
    firstYearAmount: rows.slice(0, 12).reduce((sum, r) => sum + r.amount, 0),
    totalAmount: rows.reduce((sum, r) => sum + r.amount, 0),
    endPeriod: toPeriodKey(last.fiscalYear, last.periodMonth),
    monthCount: rows.length,
  };
}

/** Thông điệp tiếng Việt của một mã chặn / cảnh báo; mã lạ hiện nguyên thông điệp của backend */
export function describeIssue(issue: FixedAssetIssue): string {
  return FIXED_ASSET_ISSUE_MAP[issue.code] ?? issue.message;
}

/** Bỏ các chặn / cảnh báo trùng nhau */
export function dedupeIssues(issues: FixedAssetIssue[]): FixedAssetIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = `${issue.code}|${issue.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Kỳ khấu hao kế tiếp của tài sản: kỳ sau kỳ đã khấu hao gần nhất, chưa có thì tháng bắt đầu cơ sở tính */
export function getNextDepreciationPeriod(asset: FixedAsset): { year: number; month: number } {
  const base = asset.lastDepreciatedPeriod
    ? dayjs(`${asset.lastDepreciatedPeriod}-01`).add(1, 'month')
    : dayjs(asset.basisStartDate);
  return { year: base.year(), month: base.month() + 1 };
}

/**
 * Bản nháp xem lịch sau điều chỉnh: `assetId` + kỳ hiệu lực + các giá trị mới;
 * backend tính từ tài sản thật nên các trường tính toán chỉ cần điền đủ theo tài sản hiện tại.
 */
export function buildAdjustPreviewDraft(
  asset: FixedAsset,
  adjust: Pick<
    FixedAssetAdjustPayload,
    'effectiveYear' | 'effectiveMonth' | 'newOriginalCost' | 'newResidualValue' | 'newRemainingMonths'
  >,
): FixedAssetScheduleDraft {
  return {
    assetGroup: asset.assetGroup,
    usageGroup: asset.usageGroup,
    acquisitionType: asset.acquisitionType,
    inServiceDate: asset.inServiceDate,
    originalCost: asset.originalCost,
    residualValue: asset.residualValue,
    isDepreciable: asset.isDepreciable,
    usefulLifeMonths: asset.usefulLifeMonths,
    depreciationMethod: asset.depreciationMethod,
    depreciationStartDate: asset.depreciationStartDate,
    assetId: asset.id,
    effectiveYear: adjust.effectiveYear,
    effectiveMonth: adjust.effectiveMonth,
    newOriginalCost: adjust.newOriginalCost ?? null,
    newResidualValue: adjust.newResidualValue ?? null,
    newRemainingMonths: adjust.newRemainingMonths ?? null,
  };
}

/** Mã lỗi nghiệp vụ trong `{ details: { code } }` của backend */
export function getApiErrorCode(err: unknown): string | null {
  const code = (err as { response?: { data?: { details?: { code?: unknown } } } } | null)?.response?.data?.details?.code;
  return typeof code === 'string' ? code : null;
}

/**
 * Thông điệp lỗi của thao tác TSCĐ: mã có trong `FIXED_ASSET_ERROR_PREFER_MAP` luôn dùng nhãn của FE (rõ việc cần làm),
 * còn lại ưu tiên thông điệp cụ thể của backend, thiếu mới dùng nhãn theo mã.
 */
export function getFixedAssetErrorMessage(err: unknown, fallback: string): string {
  const code = getApiErrorCode(err);
  if (code && FIXED_ASSET_ERROR_PREFER_MAP.has(code)) return FIXED_ASSET_ISSUE_MAP[code] ?? fallback;
  const message = getErrorMessage(err, '');
  if (message) return message;
  return (code && FIXED_ASSET_ISSUE_MAP[code]) || fallback;
}
