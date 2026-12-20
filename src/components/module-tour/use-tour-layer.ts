import { useEffect, useRef, type RefObject } from 'react';
import { afterLayerBack, isTopLayer, lockScroll, popLayer, pushLayer, unlockScroll } from '@/components-remake/layers';

interface TourLayerHandlers {
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

// Back đóng tour, khóa cuộn nền, phím ← → Esc và giữ Tab trong lớp tour
export function useTourLayer(isOpen: boolean, panelRef: RefObject<HTMLDivElement | null>, handlers: TourLayerHandlers) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!isOpen) return;
    let layer: symbol | null = null;
    let cancelled = false;
    // Lớp chào mừng vừa đóng còn đang lùi lịch sử: chờ lùi xong mới thêm lớp, nếu không tour bị chính lần lùi đó đóng
    const timer = setTimeout(() => {
      afterLayerBack(() => {
        if (!cancelled) layer = pushLayer(() => ref.current.onClose());
      });
    }, 0);
    lockScroll();
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (layer && !isTopLayer(layer)) return;
      e.stopImmediatePropagation();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') e.preventDefault();
      if (e.key === 'Escape') ref.current.onClose();
      if (e.key === 'ArrowLeft') ref.current.onPrev();
      if (e.key === 'ArrowRight') ref.current.onNext();
      const panel = panelRef.current;
      if (e.key !== 'Tab' || !panel) return;
      const items = panel.querySelectorAll<HTMLElement>('button:not([disabled])');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !panel.contains(active) || active === panel;
      if (e.shiftKey && (outside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      if (layer) popLayer(layer);
      unlockScroll();
    };
  }, [isOpen, panelRef]);
}
