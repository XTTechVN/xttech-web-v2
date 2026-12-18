import { OVERHEAD_ADJUSTMENT_ERROR_MAP, OVERHEAD_RULE_ERROR_MAP } from '@/config/finance-overhead';
import { getErrorCode, showErrorToast } from '@/utils';

const MESSAGE_BY_CODE: Record<string, string> = {
  ...OVERHEAD_ADJUSTMENT_ERROR_MAP,
  ...OVERHEAD_RULE_ERROR_MAP,
};

/** Câu tiếng Việt của mã lỗi phân bổ / cấu hình quy tắc; `undefined` khi không phải mã đã biết */
export function getOverheadErrorMessage(err: unknown): string | undefined {
  const code = getErrorCode(err);
  return code === undefined ? undefined : MESSAGE_BY_CODE[code];
}

/** Toast lỗi phân bổ: mã đã biết hiện câu tiếng Việt theo `details.code`, còn lại dùng thông báo của máy chủ */
export function showOverheadAllocationError(err: unknown, fallback: string): void {
  const message = getOverheadErrorMessage(err);
  if (message) {
    showErrorToast(message);
    return;
  }
  showErrorToast(err, fallback);
}
