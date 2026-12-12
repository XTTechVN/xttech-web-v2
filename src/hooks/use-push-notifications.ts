'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { registerPushDevice } from '@/actions/chat';
import { APP_VERSION } from '@/config';
import { useAuthStore } from '@/stores';
import { NativeCall } from '@/utils/native-call';
import { getDeviceAppVersion } from '@/utils/app-update';
import { savePushToken, saveVoipToken } from '@/utils/push-notifications';
import { readNotification, refreshNotifications, toAppPath } from '@/utils/notification';
import type { NotificationPushData } from '@/types';
import { useCan } from './use-can';

const CHAT_CHANNEL = { id: 'chat', name: 'Tin nhắn', importance: 5 } as const;
const WORK_CHANNEL = { id: 'work', name: 'Công việc và phê duyệt', importance: 4 } as const;

/**
 * Đăng ký nhận thông báo đẩy (công việc, phê duyệt, tin nhắn) trên app Android/iOS (mount một lần ở AuthClientLayout).
 * Chỉ cần là app native và đã đăng nhập (máy chủ tự lọc người nhận theo quyền); từ chối quyền thông báo thì bỏ qua êm.
 * iOS: thêm token PushKit VoIP (cuộc gọi đến qua CallKit), không phụ thuộc quyền thông báo.
 */
export function usePushNotifications() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { can, isReady } = useCan();
  const enabled = isAuthenticated && isReady && Capacitor.isNativePlatform();
  // Cùng điều kiện nhận cuộc gọi của ChatCallProvider (chat:read + chat:call + chat:create): không có quyền gọi thì CallKit cũng không reo
  const voipEnabled = enabled && can('chat:read') && can('chat:call') && can('chat:create') && Capacitor.getPlatform() === 'ios';

  useEffect(() => {
    if (!voipEnabled) return;
    let active = true;
    let registered = '';
    let removeListener: (() => void) | null = null;

    const register = (token: string) => {
      if (!active || token === registered) return;
      registered = token;
      saveVoipToken(token);
      void registerPushDevice({ token, platform: 'ios_voip', appVersion: APP_VERSION }).catch(() => undefined);
    };

    const start = async () => {
      // Đăng nhập lại sau khi đăng xuất / phiên hết hạn: bật lại PushKit (đã tắt ở clearPushRegistration)
      await NativeCall.setVoipEnabled(true);
      const remove = await NativeCall.onVoipToken(register);
      if (!active) return remove();
      removeListener = remove;
      // Token có sẵn thì đăng ký ngay; chưa có thì chờ sự kiện voipToken
      const token = await NativeCall.getVoipToken();
      if (token) register(token);
    };
    void start();

    return () => {
      active = false;
      removeListener?.();
    };
  }, [voipEnabled]);

  useEffect(() => {
    if (!enabled) return;
    const platform = Capacitor.getPlatform();
    if (platform !== 'android' && platform !== 'ios') return;

    let active = true;
    const handles: PluginListenerHandle[] = [];
    const listen = async (pending: Promise<PluginListenerHandle>) => {
      const handle = await pending;
      if (active) handles.push(handle);
      else void handle.remove();
    };

    const start = async () => {
      try {
        await listen(
          PushNotifications.addListener('registration', ({ value }) => {
            savePushToken(value);
            void getDeviceAppVersion()
              .then((appVersion) => registerPushDevice({ token: value, platform, appVersion }))
              .catch(() => undefined);
          }),
        );
        // Lỗi đăng ký (chưa có cấu hình Firebase/APNs, không có mạng): chỉ ghi log, không báo người dùng
        await listen(PushNotifications.addListener('registrationError', (error) => console.warn('[Push] Không đăng ký được thông báo đẩy:', error.error)));
        // Thông báo công việc tới lúc đang mở app: cập nhật chuông. Tin nhắn đã có WebSocket lo.
        await listen(
          PushNotifications.addListener('pushNotificationReceived', ({ data }) => {
            if ((data as Partial<NotificationPushData> | undefined)?.type === 'event') refreshNotifications();
          }),
        );
        // Chạm vào thông báo: mở đúng trang (công việc) hoặc đúng cuộc trò chuyện (tin nhắn)
        await listen(
          PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
            const event = notification.data as Partial<NotificationPushData> | undefined;
            if (event?.type === 'event') {
              readNotification(Number(event.notificationId));
              const path = toAppPath(event.url);
              if (path) router.push(path);
              return;
            }
            const conversationId = Number(notification.data?.conversationId);
            if (Number.isInteger(conversationId) && conversationId > 0) router.push(`/chat?c=${conversationId}`);
          }),
        );

        let permission = await PushNotifications.checkPermissions();
        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
          permission = await PushNotifications.requestPermissions();
        }
        if (permission.receive !== 'granted' || !active) return;

        // Android 8+: kênh phải có trước khi thông báo tới, máy chủ gửi với channel_id = chat hoặc work
        if (platform === 'android') {
          await PushNotifications.createChannel(CHAT_CHANNEL);
          await PushNotifications.createChannel(WORK_CHANNEL);
        }
        await PushNotifications.register();
      } catch (error) {
        console.warn('[Push] Không bật được thông báo đẩy:', error);
      }
    };
    void start();

    return () => {
      active = false;
      handles.splice(0).forEach((handle) => void handle.remove());
    };
  }, [enabled, router]);
}
