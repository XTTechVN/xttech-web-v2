import { PRICE_LIST_ERROR_MAP, PRICE_RECALC_ERROR_MAP } from '@/config/supplier-price';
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
