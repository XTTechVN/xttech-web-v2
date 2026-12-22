// Một lần gọi đọc ảnh bản vẽ kèm hạn chót và thử lại: dùng chung cho lượt tổng quan và lượt chi tiết
import { isAxiosError } from 'axios';
import { createDrawingRead } from '@/actions/assistant';
import { DRAWING_CALL_TIMEOUT_MS, DRAWING_RATE_LIMIT_RETRIES, DRAWING_RATE_LIMIT_WAIT_MS } from '@/config/assistant';
import type { AssistantDrawingRead, AssistantDrawingReadPayload } from '@/types';

type ErrorBody = { details?: { code?: string } | unknown[] };

export function errorCode(data: ErrorBody | undefined): string | undefined {
  const details = data?.details;
  return details && !Array.isArray(details) ? details.code : undefined;
}

/** Ảnh này đang được đọc ở một yêu cầu khác (máy chủ khóa theo ảnh) */
function isBusy(error: unknown): boolean {
  if (!isAxiosError<ErrorBody>(error) || error.response?.status !== 429) return false;
  return errorCode(error.response.data) === 'ASSISTANT_RATE_LIMITED';
}

/** Không có phản hồi (mất mạng, quá hạn) hoặc 5xx */
export function isConnectionFailure(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  return !error.response || error.response.status >= 500;
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });

/**
 * Hạn chót mỗi yêu cầu; mất kết nối/quá hạn/5xx thử lại 1 lần, ảnh đang bận (429) chờ rồi thử lại.
 * Người dùng tự hủy thì không thử lại: máy chủ vẫn đang đọc và còn giữ khóa ảnh.
 */
export async function callRead(
  payload: AssistantDrawingReadPayload,
  image: Blob,
  signal: AbortSignal,
): Promise<AssistantDrawingRead> {
  let retriedConnection = false;
  let busyRetries = 0;
  for (;;) {
    signal.throwIfAborted();
    try {
      return await createDrawingRead(payload, image, AbortSignal.any([signal, AbortSignal.timeout(DRAWING_CALL_TIMEOUT_MS)]));
    } catch (error) {
      if (signal.aborted) throw error;
      if (isBusy(error) && busyRetries < DRAWING_RATE_LIMIT_RETRIES) {
        busyRetries += 1;
        await sleep(DRAWING_RATE_LIMIT_WAIT_MS, signal);
      } else if (isConnectionFailure(error) && !retriedConnection) {
        retriedConnection = true;
      } else {
        throw error;
      }
    }
  }
}
