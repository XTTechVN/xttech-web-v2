'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { registerPushDevice } from '@/actions/chat';
import { APP_VERSION } from '@/config';
import { useAuthStore } from '@/stores';
import { savePushToken } from '@/utils/push-notifications';
import { useCan } from './use-can';

const CHAT_CHANNEL = { id: 'chat', name: 'Tin nhắn', importance: 5 } as const;

/**
 * Đăng ký nhận thông báo đẩy tin nhắn trên app Android/iOS (mount một lần ở AuthClientLayout).
 * Chỉ chạy khi là app native, đã đăng nhập và có quyền đọc chat; người dùng từ chối quyền thì bỏ qua êm.
 */
export function usePushNotifications() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { can, isReady } = useCan();
  const enabled = isAuthenticated && isReady && can('chat:read') && Capacitor.isNativePlatform();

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
            void registerPushDevice({ token: value, platform, appVersion: APP_VERSION }).catch(() => undefined);
          }),
        );
        // Lỗi đăng ký (chưa có cấu hình Firebase/APNs, không có mạng): chỉ ghi log, không báo người dùng
        await listen(PushNotifications.addListener('registrationError', (error) => console.warn('[Push] Không đăng ký được thông báo đẩy:', error.error)));
        // Chạm vào thông báo: mở đúng cuộc trò chuyện. Thông báo tới lúc đang mở app đã được WebSocket xử lý nên không nghe.
        await listen(
          PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
            const conversationId = Number(notification.data?.conversationId);
            if (Number.isInteger(conversationId) && conversationId > 0) router.push(`/chat?c=${conversationId}`);
          }),
        );

        let permission = await PushNotifications.checkPermissions();
        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
          permission = await PushNotifications.requestPermissions();
        }
        if (permission.receive !== 'granted' || !active) return;

        // Android 8+: kênh phải có trước khi thông báo tới, máy chủ gửi với channel_id = chat
        if (platform === 'android') await PushNotifications.createChannel(CHAT_CHANNEL);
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
