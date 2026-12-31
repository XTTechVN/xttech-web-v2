import React from 'react';
import { useQueryClient } from '@tanstack/react-query';

// Chờ dữ liệu tối đa chừng này rồi hiện trang, để một truy vấn nền hay chấm nhấp nháy cố định không giữ khung xương mãi
const MAX_WAIT_MS = 3000;
const POLL_MS = 120;

// Khối nhìn thấy được (có viền, nền hay chữ) hiện nguyên khối; lớp bọc chỉ để xếp bố cục thì đi tiếp vào trong
function collectBlocks(el: HTMLElement, depth = 0): HTMLElement[] {
  const style = getComputedStyle(el);
  const painted =
    style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
    [style.borderTopWidth, style.borderBottomWidth, style.borderLeftWidth].some((w) => parseFloat(w) > 0) ||
    Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  if (depth >= 5 || painted || el.children.length === 0 || el.tagName === 'TABLE') return [el];
  return Array.from(el.children).flatMap((child) => collectBlocks(child as HTMLElement, depth + 1));
}

/** Các khối đang nằm trong khung nhìn hiện mờ dần lần lượt từ trên xuống */
function revealBlocks(container: HTMLElement, page: HTMLElement) {
  const view = container.getBoundingClientRect();
  const blocks = Array.from(page.children)
    .flatMap((child) => collectBlocks(child as HTMLElement))
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.height > 0 && rect.top < view.bottom && rect.bottom > view.top)
    .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
  // Nhiều khối thì rút ngắn nhịp để tổng thời gian không kéo dài
  const step = Math.min(45, 300 / Math.max(blocks.length, 1));
  blocks.forEach(({ el }, i) => {
    el.animate([{ opacity: 0, scale: '0.97' }, { opacity: 1, scale: '1' }], { duration: 240, delay: i * step, easing: 'ease-out', fill: 'backwards' });
  });
}

/**
 * Chuyển trang từ menu: khung xương hiện ngay, trang mới dựng ẩn phía dưới; có dữ liệu thì các khối hiện dần.
 */
export function usePageReveal(path: string) {
  const queryClient = useQueryClient();
  const contentRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const [cover, setCover] = React.useState<{ to: string; from: string } | null>(null);
  const pending = React.useRef(false);

  // Đi chỗ khác giữa chừng (nút Back, link) thì bỏ khung xương
  if (cover && path !== cover.from && path !== cover.to) setCover(null);
  const arrived = Boolean(cover) && path === cover?.to;

  React.useEffect(() => {
    if (!cover || !arrived) return;
    const startedAt = Date.now();
    let calm = 0;
    const timer = window.setInterval(() => {
      const busy = queryClient.isFetching() > 0 || Boolean(pageRef.current?.querySelector('.animate-pulse:not(.rounded-full)'));
      calm = busy ? 0 : calm + 1;
      // Hai nhịp liền không còn gì đang tải mới coi là xong (truy vấn con thường bắt đầu trễ một nhịp)
      if (calm < 2 && Date.now() - startedAt < MAX_WAIT_MS) return;
      pending.current = true;
      setCover(null);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [cover, arrived, queryClient]);

  React.useLayoutEffect(() => {
    if (cover || !pending.current) return;
    pending.current = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (contentRef.current && pageRef.current) revealBlocks(contentRef.current, pageRef.current);
  }, [cover]);

  return {
    contentRef,
    pageRef,
    /** Trang đang chờ, để vẽ khung xương; null là không che */
    coverPath: cover?.to ?? null,
    /** URL đã sang trang mới (dựng nội dung ẩn bên dưới khung xương) */
    arrived,
    startReveal: (to: string) => {
      pending.current = false;
      setCover({ to, from: path });
    },
  };
}
