import { useRef } from 'react';

const MOVE_TOLERANCE = 10;
const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

/**
 * Bấm giữ (chỉ điện thoại, dưới 768px) để mở menu tin. Nhấc tay hoặc kéo xa hơn 10px thì hủy (đang cuộn).
 * Sau khi đã mở, chặn cú click sinh ra lúc nhấc tay để không bấm nhầm vào ảnh, liên kết dưới ngón tay.
 */
export function useLongPress(onLong: () => void, enabled: boolean, ms = 450) {
  const timer = useRef<number | undefined>(undefined);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const cancel = () => {
    window.clearTimeout(timer.current);
    origin.current = null;
  };

  return {
    onTouchStart: (e: React.TouchEvent) => {
      if (!enabled || !isPhone()) return;
      const t = e.touches[0];
      origin.current = { x: t.clientX, y: t.clientY };
      fired.current = false;
      timer.current = window.setTimeout(() => {
        origin.current = null;
        fired.current = true;
        navigator.vibrate?.(10);
        onLong();
      }, ms);
    },
    onTouchMove: (e: React.TouchEvent) => {
      const from = origin.current;
      if (!from) return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - from.x, t.clientY - from.y) > MOVE_TOLERANCE) cancel();
    },
    onTouchEnd: cancel,
    onTouchCancel: cancel,
    // Android bắn contextmenu khi bấm giữ: chặn để không hiện menu của trình duyệt
    onContextMenu: (e: React.MouseEvent) => {
      if (enabled && isPhone()) e.preventDefault();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!fired.current) return;
      fired.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
