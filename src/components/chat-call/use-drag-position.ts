import { useEffect, useState } from 'react';

const MOVE_THRESHOLD_PX = 5;
const EDGE_PX = 8;

interface Point {
  left: number;
  top: number;
}

/**
 * Kéo một khối `position: fixed` (`el`) bằng chuột/cảm ứng, không rời khỏi màn hình. Trả về vị trí đã kéo
 * (null = chưa kéo, dùng vị trí CSS mặc định). Bấm bình thường vẫn tới nút bên trong; chỉ khi di chuyển quá vài px
 * mới coi là kéo, và khi đó bỏ cú bấm kết thúc để không kích hoạt nút dưới tay.
 */
export function useDragPosition(el: HTMLElement | null, enabled: boolean): Point | null {
  const [pos, setPos] = useState<Point | null>(null);

  useEffect(() => {
    if (!el || !enabled) return;
    const clamp = (p: Point): Point => ({
      left: Math.min(Math.max(EDGE_PX, p.left), Math.max(EDGE_PX, window.innerWidth - el.offsetWidth - EDGE_PX)),
      top: Math.min(Math.max(EDGE_PX, p.top), Math.max(EDGE_PX, window.innerHeight - el.offsetHeight - EDGE_PX)),
    });
    let drag: { dx: number; dy: number; x: number; y: number; moving: boolean; id: number } | null = null;
    let justDragged = false;

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const box = el.getBoundingClientRect();
      drag = { dx: e.clientX - box.left, dy: e.clientY - box.top, x: e.clientX, y: e.clientY, moving: false, id: e.pointerId };
    };
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moving) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < MOVE_THRESHOLD_PX) return;
        drag.moving = true;
        el.setPointerCapture(e.pointerId); // chỉ bắt con trỏ khi đã kéo thật, để cú bấm thường không bị đổi đích
      }
      setPos(clamp({ left: e.clientX - drag.dx, top: e.clientY - drag.dy }));
    };
    const up = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      justDragged = drag.moving;
      if (drag.moving) el.releasePointerCapture(e.pointerId);
      drag = null;
    };
    const click = (e: MouseEvent) => {
      if (!justDragged) return;
      justDragged = false;
      e.stopPropagation();
      e.preventDefault();
    };
    const resize = () => setPos((cur) => (cur ? clamp(cur) : cur));

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    window.addEventListener('resize', resize);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      window.removeEventListener('resize', resize);
    };
  }, [el, enabled]);

  return pos;
}
