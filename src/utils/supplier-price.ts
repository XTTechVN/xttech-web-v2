import { PRICE_LIST_ERROR_MAP, PRICE_RECALC_ERROR_MAP } from '@/config/supplier-price';
import type { PriceUnit } from '@/types';
import { getErrorMessage } from './error';

type ApiErrorShape = { response?: { status?: number; data?: { details?: { code?: unknown } } } } | null;

/** Mã lỗi `details.code` của API (undefined nếu lỗi không theo envelope) */
export function getApiErrorCode(err: unknown): string | undefined {
  const code = (err as ApiErrorShape)?.response?.data?.details?.code;
  return typeof code === 'string' ? code : undefined;
}

/** Thông báo cho lỗi của bảng giá NCC: ưu tiên message của Backend, thiếu thì dùng bảng nhãn theo mã lỗi */
export function getPriceListErrorMessage(err: unknown, fallback: string): string {
  const code = getApiErrorCode(err);
  return getErrorMessage(err, (code && PRICE_LIST_ERROR_MAP[code]) || fallback);
}

/** Thông báo cho lỗi "Tính lại giá vốn" của vị trí cửa: ưu tiên bảng nhãn theo mã lỗi, thiếu thì dùng message của Backend */
export function getPriceRecalcErrorMessage(err: unknown, fallback: string): string {
  const code = getApiErrorCode(err);
  return (code && PRICE_RECALC_ERROR_MAP[code]) || getPriceListErrorMessage(err, fallback);
}

/** Số lượng tối đa người dùng nhập cho một hạng mục: đơn vị đếm nguyên 1..99, mét dài 0,01..999,99 (khớp BE `Selection.quantity`) */
const MAX_COUNT_QTY = 99;
const MIN_METER_QTY = 0.01;
const MAX_METER_QTY = 999.99;

/**
 * Chuỗi gõ (nhận cả dấu phẩy thập phân) → số lượng hợp lệ theo đơn vị; `null` khi rỗng hoặc chưa phải số (đang gõ dở).
 * `meter` làm tròn 2 chữ số thập phân trong 0,01..999,99; đơn vị đếm làm tròn nguyên trong 1..99;
 * `m2` luôn 1 vì BE tính theo diện tích cửa và bỏ qua số lượng.
 */
export function clampPriceQuantity(unit: PriceUnit | (string & {}), raw: string | number): number | null {
  if (unit === 'm2') return 1;
  const text = typeof raw === 'number' ? String(raw) : raw.trim().replace(',', '.');
  if (text === '') return null;
  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  if (unit === 'meter') return Math.min(MAX_METER_QTY, Math.max(MIN_METER_QTY, Math.round(value * 100) / 100));
  return Math.min(MAX_COUNT_QTY, Math.max(1, Math.round(value)));
}

/** Độ dày tường hợp lệ (mm, khớp BE `wallThicknessMm` 1..1000) */
export const WALL_THICKNESS_MIN_MM = 1;
export const WALL_THICKNESS_MAX_MM = 1000;

/** Chuỗi gõ → độ dày tường nguyên trong 1..1000; `null` khi rỗng / không có chữ số */
export function parseWallThickness(raw: string): number | null {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return null;
  return Math.min(WALL_THICKNESS_MAX_MM, Math.max(WALL_THICKNESS_MIN_MM, Number(digits)));
}
