import { Capacitor, registerPlugin } from '@capacitor/core';
import type { NativeCallAction, NativeCallPlugin } from '@/types';

// Plugin Android tự viết (cuộc gọi đến khi app ở nền/tắt). Web và iOS không có: mọi hàm bên dưới là no-op an toàn.
const plugin = registerPlugin<NativeCallPlugin>('NativeCall');

const NO_ACTION: NativeCallAction = { action: 'none' };

const isAndroid = (): boolean => Capacitor.getPlatform() === 'android';

export const NativeCall = {
  /** Chỉ app Android mới có plugin; nơi khác không có thông báo native để quản lý */
  isSupported: isAndroid,

  /** Hành động đang chờ từ thông báo native (native trả rồi xóa). Plugin thiếu (APK cũ) hoặc lỗi: coi như không có */
  async getPendingAction(): Promise<NativeCallAction> {
    if (!isAndroid()) return NO_ACTION;
    try {
      return await plugin.getPendingAction();
    } catch {
      return NO_ACTION;
    }
  },

  /** Đặt địa chỉ API cho native (lưu lại để nút Từ chối dùng khi app tắt); no-op nếu không phải Android / plugin thiếu / lỗi */
  async configure(apiBaseUrl: string): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.configure({ apiBaseUrl });
    } catch {
      // APK cũ chưa có configure hoặc địa chỉ bị từ chối: bỏ qua
    }
  },

  /** Tắt thông báo và chuông native của cuộc gọi; không bao giờ ném lỗi */
  async cancelCall(callId: string): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.cancelCall({ callId });
    } catch {
      // Plugin thiếu hoặc thông báo đã tắt: bỏ qua
    }
  },

  /** Đổ chuông + rung native. `false` khi không làm được (không phải Android, APK cũ chưa có hàm, lỗi) để nơi gọi tự phát chuông web */
  async startRinging(): Promise<boolean> {
    if (!isAndroid()) return false;
    try {
      await plugin.startRinging();
      return true;
    } catch {
      return false;
    }
  },

  /** Dừng chuông + rung native; không bao giờ ném lỗi */
  async stopRinging(): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.stopRinging();
    } catch {
      // APK cũ chưa có hàm: không có gì để dừng
    }
  },

  /** `true` khi không áp dụng (không phải Android) để không nhắc nhầm */
  async canUseFullScreenIntent(): Promise<boolean> {
    if (!isAndroid()) return true;
    try {
      return (await plugin.canUseFullScreenIntent()).value;
    } catch {
      return true;
    }
  },

  async openFullScreenIntentSettings(): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.openFullScreenIntentSettings();
    } catch {
      // Máy không mở được màn cài đặt này: bỏ qua
    }
  },

  /** Nghe hành động trên thông báo khi app đang chạy; trả hàm gỡ (no-op nếu không phải Android) */
  async onCallAction(listener: (action: NativeCallAction) => void): Promise<() => void> {
    if (!isAndroid()) return () => undefined;
    try {
      const handle = await plugin.addListener('callAction', (action) => {
        if (action.action !== 'none') listener(action);
      });
      return () => void handle.remove();
    } catch {
      return () => undefined;
    }
  },
};
