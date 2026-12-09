import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { unregisterPushDevice } from '@/actions/chat';

// Token thông báo đẩy của máy này, lưu lại để huỷ khi đăng xuất (lúc đó hook đăng ký không còn chạy)
const PUSH_TOKEN_KEY = 'xt-push-token';
// Đăng xuất không được chờ mạng chậm: quá hạn thì bỏ qua, token hỏng sẽ được máy chủ dọn khi gửi lỗi
const CLEANUP_TIMEOUT_MS = 3000;

export const savePushToken = (token: string): void => {
  try {
    localStorage.setItem(PUSH_TOKEN_KEY, token);
  } catch {
    // Không lưu được (chế độ riêng tư, hết dung lượng): chỉ mất bước huỷ chủ động khi đăng xuất
  }
};

const takePushToken = (): string | null => {
  try {
    const token = localStorage.getItem(PUSH_TOKEN_KEY);
    localStorage.removeItem(PUSH_TOKEN_KEY);
    return token;
  } catch {
    return null;
  }
};

/**
 * Huỷ đăng ký thông báo đẩy của máy này (cố gắng hết sức, không bao giờ ném lỗi, không chờ quá vài giây).
 * `notifyServer = false` khi phiên đã hết hạn (không còn quyền gọi API): chỉ dọn phía máy.
 */
export const clearPushRegistration = async (notifyServer = true): Promise<void> => {
  if (!Capacitor.isNativePlatform()) return;
  const token = takePushToken();
  if (!token) return;
  const cleanup = (async () => {
    try {
      if (notifyServer) await unregisterPushDevice(token);
    } catch {
      // Mất mạng hoặc phiên hỏng: bỏ qua
    }
    try {
      await PushNotifications.unregister();
    } catch {
      // Plugin chưa sẵn sàng: bỏ qua
    }
  })();
  await Promise.race([cleanup, new Promise<void>((resolve) => setTimeout(resolve, CLEANUP_TIMEOUT_MS))]);
};
