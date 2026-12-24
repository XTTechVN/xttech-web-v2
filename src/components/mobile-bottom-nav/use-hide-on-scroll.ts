'use client';

import { useEffect, useState } from 'react';

/** Ẩn khi cuộn xuống, hiện lại khi cuộn ngược lên hoặc đã tới cuối trang. Chỉ nghe vùng cuộn có `data-scroll-root` */
export function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-scroll-root]');
    if (!root) return;
    let last = root.scrollTop;
    const onScroll = () => {
      const top = root.scrollTop;
      const atEnd = top + root.clientHeight >= root.scrollHeight - 8;
      // Bỏ qua rung tay dưới 8px
      if (!atEnd && Math.abs(top - last) < 8) return;
      setHidden(!atEnd && top > last && top > 48);
      last = top;
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, []);

  return hidden;
}
