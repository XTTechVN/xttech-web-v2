'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface PdfPageSize {
  /** Kích thước ở tỉ lệ 1, đã tính hướng quay nội tại (/Rotate) của trang */
  width: number;
  height: number;
  /** Hướng quay nội tại của trang (0/90/180/270), cộng với góc xoay của người dùng khi vẽ */
  rotate: number;
}

/** Chiều rộng vùng nội dung. Chỉ cập nhật khi chiều RỘNG đổi: thanh địa chỉ trên mobile co giãn (đổi chiều cao) không làm vẽ lại. */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = 0;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next === last) return;
      last = next;
      setWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}

/**
 * Theo dõi trang nào gần vùng nhìn (cần vẽ canvas) và trang nào đang nằm giữa màn hình (trang hiện tại).
 * Trang đăng ký phần tử qua `register`; hai IntersectionObserver dùng chung cho mọi trang.
 */
export function usePdfPageVisibility(containerRef: RefObject<HTMLElement | null>, enabled: boolean) {
  const elements = useRef(new Map<number, Element>());
  const observers = useRef<{ near: IntersectionObserver; mid: IntersectionObserver } | null>(null);
  const [nearPages, setNearPages] = useState<ReadonlySet<number>>(() => new Set());
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const root = containerRef.current;
    if (!enabled || !root) return;
    const pageOf = (entry: IntersectionObserverEntry) => Number((entry.target as HTMLElement).dataset.page);

    const near = new IntersectionObserver(
      (entries) => {
        setNearPages((prev) => {
          const next = new Set(prev);
          for (const entry of entries) {
            if (entry.isIntersecting) next.add(pageOf(entry));
            else next.delete(pageOf(entry));
          }
          const same = next.size === prev.size && [...next].every((n) => prev.has(n));
          return same ? prev : next;
        });
      },
      { root, rootMargin: '100% 0px' },
    );
    // Dải mỏng giữa màn hình: trang nào chạm dải này là trang đang xem
    const mid = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).map(pageOf);
        if (hit.length > 0) setCurrentPage(Math.min(...hit));
      },
      { root, rootMargin: '-45% 0px -45% 0px' },
    );

    elements.current.forEach((el) => {
      near.observe(el);
      mid.observe(el);
    });
    observers.current = { near, mid };
    return () => {
      near.disconnect();
      mid.disconnect();
      observers.current = null;
    };
  }, [containerRef, enabled]);

  const register = useCallback((pageNumber: number, el: Element | null) => {
    const prev = elements.current.get(pageNumber);
    if (prev && prev !== el) {
      observers.current?.near.unobserve(prev);
      observers.current?.mid.unobserve(prev);
      elements.current.delete(pageNumber);
    }
    if (el) {
      elements.current.set(pageNumber, el);
      observers.current?.near.observe(el);
      observers.current?.mid.observe(el);
    }
  }, []);

  return { nearPages, currentPage, register };
}

const SIZE_CHUNK = 40;

/** Đọc kích thước (tỉ lệ 1) của mọi trang để dựng khung giữ chỗ đúng tỉ lệ, tránh giật bố cục khi cuộn. */
export async function loadPdfPageSizes(
  pdf: PDFDocumentProxy,
  onProgress: (sizes: PdfPageSize[]) => void,
  isStale: () => boolean,
): Promise<void> {
  const sizes: PdfPageSize[] = [];
  for (let start = 1; start <= pdf.numPages; start += SIZE_CHUNK) {
    const end = Math.min(start + SIZE_CHUNK - 1, pdf.numPages);
    const numbers = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    const chunk = await Promise.all(
      numbers.map(async (n) => {
        const page = await pdf.getPage(n);
        const { width, height } = page.getViewport({ scale: 1 });
        const rotate = ((page.rotate % 360) + 360) % 360;
        page.cleanup();
        return { width, height, rotate };
      }),
    );
    if (isStale()) return;
    sizes.push(...chunk);
    onProgress([...sizes]);
  }
}
