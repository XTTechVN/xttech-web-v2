'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { X } from 'lucide-react';
import { isTopLayer, lockScroll, popLayer, pushLayer, unlockScroll } from '@/components-remake/layers';
import { TRIAL_WELCOME_TEXT as TEXT } from '@/config/trial-welcome';
import { useMeStore } from '@/stores/useMeStore';
import { useModuleTourStore } from '@/stores/useModuleTourStore';
import { WavePanel } from './wave-panel';
import { WelcomeHeader } from './welcome-header';
import { WelcomeOffer } from './welcome-offer';

const noopSubscribe = () => () => {};

// Lớp phủ toàn màn hình chào mừng gói dùng thử. Cố ý không dùng Drawer/Modal: nội dung nằm thẳng trên nền mờ.
export function TrialWelcomeOverlay() {
  const userId = useMeStore((s) => s.me?.user.id);
  const welcome = useMeStore((s) => s.me?.trialWelcome);
  const dismissedFor = useMeStore((s) => s.trialWelcomeDismissedFor);
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  // đang ở tour (kể cả sau khi tải lại trang) thì không hiện lại lớp chào mừng
  const inTour = useModuleTourStore((s) => !!userId && s.userId === userId);
  const isOpen = isClient && !!welcome && !!userId && dismissedFor !== userId && !inTour;

  const dismiss = useCallback(() => {
    const store = useMeStore.getState();
    if (!userId || store.trialWelcomeDismissedFor === userId) return;
    // chỉ ẩn trong phiên này: chỉ "Hoàn tất" ở cuối tour mới đánh dấu đã xem
    store.dismissTrialWelcome(userId);
  }, [userId]);

  // "Bắt đầu sử dụng" và trượt lên: đóng lớp chào mừng rồi mở tour giới thiệu module
  const start = useCallback(() => {
    dismiss();
    if (userId) useModuleTourStore.getState().start(userId);
  }, [dismiss, userId]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    let layer: symbol | null = null;
    // hoãn một nhịp: effect chạy hai lần ở dev sẽ không làm lệch lịch sử trình duyệt
    const timer = setTimeout(() => {
      layer = pushLayer(dismiss);
    }, 0);
    lockScroll();
    panelRef.current?.focus();

    // Bắt ở pha capture để phím tắt toàn cục (Ctrl+K...) không lọt ra phía sau
    const onKey = (e: KeyboardEvent) => {
      if (layer && !isTopLayer(layer)) return;
      e.stopImmediatePropagation();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') e.preventDefault();
      if (e.key === 'Escape') dismiss();
      if (e.key !== 'Tab') return;
      const panel = panelRef.current;
      const items = panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!panel || !items?.length) return;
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
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      if (layer) popLayer(layer);
      unlockScroll();
      previous?.focus();
    };
  }, [isOpen, dismiss]);

  if (!isClient) return null;

  const list: Variants = { hidden: {}, shown: { transition: { staggerChildren: reduced ? 0 : 0.09, delayChildren: 0.35 } } };
  const item: Variants = {
    hidden: { opacity: 0, y: reduced ? 0 : 18 },
    shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && welcome && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={TEXT.ariaLabel}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, delay: reduced ? 0 : 0.2 } }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[100] h-dvh overflow-x-hidden overflow-y-auto overscroll-contain bg-white/20 font-body text-white outline-none backdrop-blur-[3px]"
        >
          <button
            type="button"
            aria-label={TEXT.close}
            onClick={dismiss}
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <X size={20} />
          </button>

          <div className="flex min-h-full flex-col">
            <WavePanel side="top" reduced={!!reduced}>
              <WelcomeHeader welcome={welcome} list={list} item={item} />
            </WavePanel>

            <div className="flex flex-1 items-center justify-center px-4 py-1">
              <motion.p
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: reduced ? 0 : 0.8 }}
                className="flex flex-wrap justify-center gap-x-2 rounded-xl bg-white/90 px-4 py-2 text-center text-[13px] font-semibold text-slate-700 shadow-lg"
              >
                <span>{TEXT.workspace}</span>
                <span aria-hidden className="hidden text-slate-300 sm:inline">
                  •
                </span>
                <span className="text-primary">{TEXT.activated(welcome.planName)}</span>
              </motion.p>
            </div>

            <WavePanel side="bottom" reduced={!!reduced}>
              <WelcomeOffer list={list} item={item} onStart={start} />
            </WavePanel>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
