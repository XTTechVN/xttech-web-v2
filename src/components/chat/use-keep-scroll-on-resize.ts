import { useEffect, type RefObject } from 'react';

/**
 * Khung tin co lại (bàn phím ảo bật lên, ô nhập cao thêm) thì giữ phần đáy đang xem: đang ở đáy thì cuộn xuống đáy,
 * đang đọc tin cũ thì dịch `scrollTop` đúng bằng phần co lại để nội dung đẩy lên theo, không bị che. Khung giãn ra (đóng bàn phím) làm ngược lại.
 */
export function useKeepScrollOnResize(listRef: RefObject<HTMLElement | null>, stickRef: RefObject<boolean>) {
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let height = el.clientHeight;
    const observer = new ResizeObserver(() => {
      const delta = height - el.clientHeight;
      height = el.clientHeight;
      if (delta === 0) return;
      if (stickRef.current) el.scrollTop = el.scrollHeight;
      else el.scrollTop += delta;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [listRef, stickRef]);
}
