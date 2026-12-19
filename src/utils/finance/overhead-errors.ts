import {
  OVERHEAD_ADJUSTMENT_ERROR_MAP,
  OVERHEAD_RULE_ERROR_MAP,
  OVERHEAD_RUN_ERROR_MAP,
} from '@/config/finance-overhead';
import type { OverheadAllocationPreview } from '@/types';
import { getErrorCode, showErrorToast } from '@/utils';

const MESSAGE_BY_CODE: Record<string, string> = {
  ...OVERHEAD_ADJUSTMENT_ERROR_MAP,
  ...OVERHEAD_RULE_ERROR_MAP,
  ...OVERHEAD_RUN_ERROR_MAP,
};

/** Lý do bản xem trước không chạy được; `null` khi chạy được hoặc máy chủ không nêu lý do */
export function getOverheadBlockedText(preview: OverheadAllocationPreview): string | null {
  const { canExecute, blockedReason, blockedMessage } = preview;
  if (canExecute || !blockedReason) return null;
  if (SERVER_MESSAGE_FIRST.has(blockedReason) && blockedMessage) return blockedMessage;
  return MESSAGE_BY_CODE[blockedReason] ?? blockedMessage ?? blockedReason;
}

// Câu của máy chủ có số tiền và tài khoản cụ thể nên ưu tiên hơn câu trong từ điển
const SERVER_MESSAGE_FIRST: ReadonlySet<string> = new Set(['OVERHEAD_NEGATIVE_NET']);

/** Câu tiếng Việt của mã lỗi phân bổ / cấu hình quy tắc; `undefined` khi không phải mã đã biết */
export function getOverheadErrorMessage(err: unknown): string | undefined {
  const code = getErrorCode(err);
  // `undefined` để nơi gọi rơi về `details.message` của máy chủ
  return code === undefined || SERVER_MESSAGE_FIRST.has(code) ? undefined : MESSAGE_BY_CODE[code];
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
