import { useRef, useState } from 'react';

const LOCK_DISTANCE = 10;
const TRIGGER_DISTANCE = 64;
const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

/**
 * Vuốt ngang một tin (điện thoại) để trả lời nhanh, theo cả hai hướng. Cần `touch-action: pan-y` trên phần tử để cuộn dọc
 * vẫn của trình duyệt. `offset` là độ dịch hiển thị (px): hướng vào giữa màn hình dịch nhiều hơn hướng ra mép để không tràn khung.
 * `interior` là dấu của hướng vào giữa (+1: sang phải, -1: sang trái).
 */
export function useSwipeReply(onReply: () => void, enabled: boolean, interior: 1 | -1) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const mode = useRef<'idle' | 'swipe' | 'scroll'>('idle');
  const raw = useRef(0);

  const reset = () => {
    origin.current = null;
    mode.current = 'idle';
    raw.current = 0;
    setDragging(false);
    setOffset(0);
    setProgress(0);
  };

  const handlers = {
    onTouchStart: (e: React.TouchEvent) => {
      if (!enabled || !isPhone() || (e.target as HTMLElement).closest('input, audio, video, [role="slider"]')) return;
      const t = e.touches[0];
      origin.current = { x: t.clientX, y: t.clientY };
      mode.current = 'idle';
      raw.current = 0;
    },
    onTouchMove: (e: React.TouchEvent) => {
      const from = origin.current;
      if (!from || mode.current === 'scroll') return;
      const t = e.touches[0];
      const dx = t.clientX - from.x;
      const dy = t.clientY - from.y;
      if (mode.current === 'idle') {
        if (Math.hypot(dx, dy) < LOCK_DISTANCE) return;
        mode.current = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'swipe' : 'scroll';
        if (mode.current === 'scroll') return;
        setDragging(true);
      }
      raw.current = dx;
      setProgress(Math.min(1, Math.abs(dx) / TRIGGER_DISTANCE));
      const toInterior = Math.sign(dx) === interior;
      setOffset(Math.sign(dx) * Math.min(Math.abs(dx) * (toInterior ? 0.5 : 0.3), toInterior ? 40 : 16));
    },
    onTouchEnd: () => {
      if (mode.current === 'swipe' && Math.abs(raw.current) >= TRIGGER_DISTANCE) {
        navigator.vibrate?.(10);
        onReply();
      }
      reset();
    },
    onTouchCancel: reset,
  };

  return { handlers, offset, dragging, progress };
}
