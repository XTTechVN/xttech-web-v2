import { Capacitor, registerPlugin } from '@capacitor/core';
import type { KeyboardFrame, KeyboardMode, NativeKeyboardPlugin } from '@/types';

// Plugin tự viết cho iOS (NativeKeyboardPlugin.swift). Android, web và bản iOS cũ chưa có: isSupported() = false.
const plugin = registerPlugin<NativeKeyboardPlugin>('NativeKeyboard');

const isSupported = (): boolean => Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('NativeKeyboard');

export const NativeKeyboard = {
  isSupported,

  setMode(mode: KeyboardMode): void {
    if (isSupported()) void plugin.setMode({ mode }).catch(() => undefined);
  },

  /** Nghe bàn phím sắp mở / đóng / đổi cỡ; trả hàm gỡ */
  onFrame(listener: (frame: KeyboardFrame) => void): () => void {
    if (!isSupported()) return () => undefined;
    const handle = plugin.addListener('frame', listener);
    return () => void handle.then((h) => h.remove()).catch(() => undefined);
  },
};

/** Rung nhẹ như gõ phím: iPhone qua plugin, Android qua WebView; nơi không hỗ trợ thì bỏ qua */
export const tapFeedback = (): void => {
  if (isSupported()) void plugin.tap().catch(() => undefined);
  else navigator.vibrate?.(10);
};
