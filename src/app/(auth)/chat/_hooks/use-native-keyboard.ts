import { useEffect, useState, type RefObject } from 'react';
import type { KeyboardFrame } from '@/types';
import { NativeKeyboard } from '@/utils/native-keyboard';

const isField = (target: EventTarget | null): target is HTMLElement => target instanceof HTMLElement && target.matches('input, textarea, [contenteditable="true"]');

/**
 * App iPhone: bàn phím báo trước chiều cao và thời gian chạy, khung chat co lại cùng nhịp. `null` khi chưa mở bàn phím lần nào
 * hoặc không phải app iPhone bản mới (dùng `useVisualViewport`).
 */
export function useNativeKeyboard(frameRef: RefObject<HTMLElement | null>): KeyboardFrame | null {
  const [frame, setFrame] = useState<KeyboardFrame | null>(null);

  useEffect(() => {
    if (!NativeKeyboard.isSupported()) return;
    NativeKeyboard.setMode('chat');
    const off = NativeKeyboard.onFrame(setFrame);
    // Ô nhập trong hộp thoại nằm ngoài khung chat (portal): để iOS tự cuộn tới, không thì bị bàn phím che.
    // Nghe `pointerdown` để kịp đổi trước khi bàn phím mở; `focusin` cho trường hợp code tự đưa con trỏ vào.
    const sync = (e: Event) => {
      if (isField(e.target)) NativeKeyboard.setMode(frameRef.current?.contains(e.target) ? 'chat' : 'form');
    };
    document.addEventListener('pointerdown', sync, true);
    document.addEventListener('focusin', sync);
    return () => {
      document.removeEventListener('pointerdown', sync, true);
      document.removeEventListener('focusin', sync);
      off();
      NativeKeyboard.setMode('off');
    };
  }, [frameRef]);

  return frame;
}
