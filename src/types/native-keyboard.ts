import type { NativeCallListenerHandle } from './native-call';

/** `chat`: trang đứng yên, ẩn thanh mũi tên / dấu tích; `form`: iOS tự cuộn tới ô nhập như thường; `off`: ngoài màn chat */
export type KeyboardMode = 'chat' | 'form' | 'off';

/** Bàn phím sắp mở, đóng hoặc đổi cỡ */
export interface KeyboardFrame {
  /** Chiều cao phần trang còn thấy được (px); không có khi bàn phím đóng */
  visibleHeight?: number;
  /** Thời gian chạy hiệu ứng của bàn phím */
  durationMs: number;
}

/** Plugin native `NativeKeyboard` (chỉ iOS) */
export interface NativeKeyboardPlugin {
  setMode(options: { mode: KeyboardMode }): Promise<void>;
  /** Rung nhẹ như gõ phím */
  tap(): Promise<void>;
  addListener(eventName: 'frame', listener: (frame: KeyboardFrame) => void): Promise<NativeCallListenerHandle>;
}
