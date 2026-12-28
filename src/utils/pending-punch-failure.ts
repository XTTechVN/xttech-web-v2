import { isAxiosError } from 'axios';
import { createPunchFailure } from '@/actions';
import type { PunchFailurePayload } from '@/types';

// Báo "Không chấm được" lúc mất mạng: giữ lại trên máy, có mạng thì gửi. Máy chủ chỉ nhận ca của hôm nay.
const KEY = 'xt-pending-punch-failure';

/** Mất mạng hoặc máy chủ lỗi: gửi lại sau được. Máy chủ từ chối (4xx) thì gửi lại cũng vô ích */
export const canRetryPunchFailure = (e: unknown) => !isAxiosError(e) || !e.response || e.response.status >= 500;

interface Pending extends PunchFailurePayload {
  userId: string;
}

export function savePendingPunchFailure(userId: string, payload: PunchFailurePayload) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...payload, userId } satisfies Pending));
  } catch {
    /* không lưu được thì thôi: ca đó sẽ được hỏi lại ở form giải trình */
  }
}

/** Gửi lại báo cáo đang chờ; trả true nếu máy chủ vừa nhận */
export async function flushPendingPunchFailure(userId: string): Promise<boolean> {
  let pending: Pending;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    pending = JSON.parse(raw) as Pending;
  } catch {
    return false;
  }
  const sameDay = new Date(pending.occurredAt).toDateString() === new Date().toDateString();
  if (pending.userId === userId && sameDay) {
    try {
      await createPunchFailure({ workShiftId: pending.workShiftId, reasonCode: pending.reasonCode, occurredAt: pending.occurredAt });
    } catch (e) {
      if (!canRetryPunchFailure(e)) localStorage.removeItem(KEY);
      return false;
    }
    localStorage.removeItem(KEY);
    return true;
  }
  localStorage.removeItem(KEY);
  return false;
}
