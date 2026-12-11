import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { unregisterPushDevice } from '@/actions/chat';
import { NativeCall } from '@/utils/native-call';

// Token thông báo đẩy của máy này, lưu lại để huỷ khi đăng xuất (lúc đó hook đăng ký không còn chạy)
const PUSH_TOKEN_KEY = 'xt-push-token';
// iOS: token PushKit VoIP (cuộc gọi đến qua CallKit), khác token thông báo
const VOIP_TOKEN_KEY = 'xt-voip-token';
// Đăng xuất không được chờ mạng chậm: quá hạn thì bỏ qua, token hỏng sẽ được máy chủ dọn khi gửi lỗi
const CLEANUP_TIMEOUT_MS = 3000;

const saveToken = (key: string, token: string): void => {
  try {
    localStorage.setItem(key, token);
  } catch {
    // Không lưu được (chế độ riêng tư, hết dung lượng): chỉ mất bước huỷ chủ động khi đăng xuất
  }
};

const takeToken = (key: string): string | null => {
  try {
    const token = localStorage.getItem(key);
    localStorage.removeItem(key);
    return token;
  } catch {
    return null;
  }
};

export const savePushToken = (token: string): void => saveToken(PUSH_TOKEN_KEY, token);

export const saveVoipToken = (token: string): void => saveToken(VOIP_TOKEN_KEY, token);

/**
 * Huỷ đăng ký thông báo đẩy và token VoIP của máy này (cố gắng hết sức, không bao giờ ném lỗi, không chờ quá vài giây).
 * `notifyServer = false` khi phiên đã hết hạn (không còn quyền gọi API): chỉ dọn phía máy.
 * iOS luôn tắt PushKit trước (kể cả phiên hết hạn) để máy thôi nhận cuộc gọi của tài khoản cũ.
 */
export const clearPushRegistration = async (notifyServer = true): Promise<void> => {
  if (!Capacitor.isNativePlatform()) return;
  await NativeCall.setVoipEnabled(false);
  const pushToken = takeToken(PUSH_TOKEN_KEY);
  const voipToken = takeToken(VOIP_TOKEN_KEY);
  if (!pushToken && !voipToken) return;
  const cleanup = (async () => {
    if (notifyServer) {
      const tokens = [pushToken, voipToken].filter((token): token is string => !!token);
      // Mất mạng hoặc phiên hỏng: bỏ qua
      await Promise.all(tokens.map((token) => unregisterPushDevice(token).catch(() => undefined)));
    }
    if (!pushToken) return;
    try {
      await PushNotifications.unregister();
    } catch {
      // Plugin chưa sẵn sàng: bỏ qua
    }
  })();
  await Promise.race([cleanup, new Promise<void>((resolve) => setTimeout(resolve, CLEANUP_TIMEOUT_MS))]);
};
