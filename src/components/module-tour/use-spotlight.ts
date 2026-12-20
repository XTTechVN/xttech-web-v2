import { useEffect, useState } from 'react';

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Spotlight {
  group: Box | null;
  items: Box[];
  /** Mục tiêu nằm trên thanh đầu trang (không thuộc menu): bảng mô tả đặt bên dưới */
  isHeader?: boolean;
}

const EMPTY: Spotlight = { group: null, items: [] };

const toBox = (el: Element, clip: DOMRect): Box | null => {
  const r = el.getBoundingClientRect();
  const top = Math.max(r.top, clip.top);
  const bottom = Math.min(r.bottom, clip.bottom);
  if (r.width === 0 || bottom - top < 8) return null;
  return { top: Math.round(top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(bottom - top) };
};

// Đo liên tục theo khung hình: nhóm menu còn đang mở ra, sidebar đang giãn hoặc cửa sổ đổi cỡ
export function useSpotlight(groupKey: string | undefined): Spotlight {
  const [spotlight, setSpotlight] = useState<Spotlight>(EMPTY);

  useEffect(() => {
    if (!groupKey) return;
    let frame = 0;
    let last = '';
    const measure = () => {
      // sidebar desktop đứng trước trong DOM; ở màn hẹp nó bị ẩn nên khung đo bằng 0
      const group = document.querySelector(`[data-tour-group="${CSS.escape(groupKey)}"]`);
      const nav = group?.closest('nav');
      let next = EMPTY;
      if (group && !nav) {
        const box = toBox(group, new DOMRect(0, 0, window.innerWidth, window.innerHeight));
        if (box) next = { group: box, items: [], isHeader: true };
      } else if (group && nav) {
        const g = group.getBoundingClientRect();
        const n = nav.getBoundingClientRect();
        if (g.width > 0) {
          if (g.top < n.top) nav.scrollTop += g.top - n.top;
          else if (g.bottom > n.bottom) nav.scrollTop += Math.min(g.bottom - n.bottom, g.top - n.top);
          next = {
            group: toBox(group, n),
            items: Array.from(group.querySelectorAll('li > button'), (el) => toBox(el, n)).filter((b): b is Box => !!b),
          };
        }
      }
      const signature = JSON.stringify(next);
      if (signature !== last) {
        last = signature;
        setSpotlight(next);
      }
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [groupKey]);

  return spotlight;
}
