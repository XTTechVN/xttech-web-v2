'use client';

import { useEffect, useRef, useState } from 'react';
import { usePageTransition } from '@/contexts';

/** Hỏi lại trước khi rời trang (nút quay lại, liên kết trong ứng dụng) nếu còn phần chưa lưu */
export function useLeaveConfirm() {
  const { navigateTo } = usePageTransition();
  const dirtyRef = useRef(false);
  const [target, setTarget] = useState<string | (() => void) | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!dirtyRef.current || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const link = (e.target as Element).closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setTarget(`${link.pathname}${link.search}`);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return {
    dirtyRef,
    leave: (href: string) => (dirtyRef.current ? setTarget(href) : navigateTo(href)),
    /** Đổi màn ngay trong trang, cũng hỏi lại nếu còn phần chưa lưu */
    switchView: (action: () => void) => (dirtyRef.current ? setTarget(() => action) : action()),
    confirmProps: {
      isOpen: target !== null,
      onKeep: () => setTarget(null),
      onDiscard: () => {
        dirtyRef.current = false;
        setTarget(null);
        if (typeof target === 'function') target();
        else if (target) navigateTo(target);
      },
    },
  };
}
