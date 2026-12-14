'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { usePageTransition } from '@/contexts';
import { HIGHLIGHT_PARAM } from '@/utils/highlight-row';

/** Chờ dữ liệu danh sách tải xong tối đa chừng này */
const WAIT_MS = 8000;
const FADE_MS = 1500;
const HIGHLIGHT_COLOR = '#fefce8';

// Bảng desktop và thẻ mobile cùng mang khóa: chỉ lấy phần tử đang hiển thị
const findVisibleRow = (key: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-highlight-id="${CSS.escape(key)}"]`)).find(
    (el) => el.getClientRects().length > 0,
  );

function flash(row: HTMLElement) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  row.scrollIntoView({ block: 'center', behavior: still ? 'instant' : 'smooth' });
  // Web Animations: tự hết, không cần dọn và không bị React vẽ lại className làm mất
  const on = { backgroundColor: HIGHLIGHT_COLOR };
  const frames = still ? [on, on] : [on, { ...on, offset: 0.5 }, { backgroundColor: 'transparent' }];
  row.animate(frames, { duration: FADE_MS });
}

function dropParam(key: string) {
  const url = new URL(window.location.href);
  if (url.searchParams.get(HIGHLIGHT_PARAM) !== key) return;
  url.searchParams.delete(HIGHLIGHT_PARAM);
  // Giữ dấu lớp (drawer, `?id=`) trong history.state; bỏ cờ nội bộ của Next, còn cờ thì Next không cập nhật useSearchParams
  const state = { ...window.history.state };
  delete state.__NA;
  delete state._N;
  delete state.__PRIVATE_NEXTJS_INTERNALS_TREE;
  window.history.replaceState(state, '', `${url.pathname}${url.search}${url.hash}`);
}

/** Mount một lần ở layout, trong `<Suspense>` (useSearchParams) */
export function RowHighlighter() {
  const pathname = usePathname();
  const key = useSearchParams().get(HIGHLIGHT_PARAM);
  // Điện thoại có màn chờ chuyển trang phủ kín: đợi nó tắt rồi mới cuộn và bôi
  const { isTransitioning } = usePageTransition();

  useEffect(() => {
    if (!key || isTransitioning) return;
    let done = false;
    let strip: number | undefined;
    const finish = () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(deadline);
      // Trễ một nhịp: lúc mới tải trang, Next chưa kịp theo dõi history
      strip = window.setTimeout(() => dropParam(key), 0);
    };
    const tryFlash = () => {
      if (done) return;
      const row = findVisibleRow(key);
      if (!row) return;
      flash(row);
      finish();
    };
    const observer = new MutationObserver(tryFlash);
    // Hết hạn mà không thấy dòng (tab khác, chưa tải tới, đã xóa): lặng lẽ bỏ tham số
    const deadline = window.setTimeout(finish, WAIT_MS);
    observer.observe(document.body, { childList: true, subtree: true });
    tryFlash();
    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(deadline);
      window.clearTimeout(strip);
    };
  }, [key, pathname, isTransitioning]);

  return null;
}
