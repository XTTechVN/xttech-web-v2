'use client';

import { useEffect } from 'react';

/** Còn phần chưa lưu: trình duyệt hỏi lại khi đóng, tải lại; `dirtyRef` để trang cha hỏi khi điều hướng trong ứng dụng */
export function useLeaveWarning(dirty: boolean, dirtyRef: React.RefObject<boolean>) {
  useEffect(() => {
    dirtyRef.current = dirty;
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      dirtyRef.current = false;
    };
  }, [dirty, dirtyRef]);
}
