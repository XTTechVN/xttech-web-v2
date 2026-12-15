'use client';

import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Reply, Smile } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/cn';
import { EmojiRow } from './message-reactions';

const MENU_WIDTH = 176;
const EMOJI_WIDTH = 232;

/** Khung cuộn gần nhất: menu phải nằm gọn trong đó */
const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
  for (let node = el?.parentElement ?? null; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
};

export interface MessageMenuItem {
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

interface Props {
  items: MessageMenuItem[];
  /** Có thì hiện nút thả cảm xúc; `myReaction` là cảm xúc mình đang chọn */
  onReact?: (emoji: string) => void;
  myReaction?: string;
  /** Tin của mình nằm sát mép phải: bảng mở lệch sang trái (vào chỗ trống), không đè lên tin */
  mine?: boolean;
}

type Panel = 'menu' | 'emoji' | null;

const BTN =
  'inline-flex size-8 items-center justify-center rounded-full text-slate-500 transition md:hover:bg-slate-100';

/**
 * Thanh công cụ cạnh tin cho máy tính, giống Messenger: thả cảm xúc, trả lời, ⋮, chỉ hiện khi rê chuột vào tin. Điện thoại (dưới 768px) ẩn thanh này và dùng bấm giữ (MessageActionSheet).
 * Bảng mở ngay dưới nút (hoặc trên nút nếu sát đáy), canh theo nút và đổi bên nếu sẽ tràn khỏi khung tin.
 */
export function MessageMenu({ items, onReact, myReaction, mine }: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const [place, setPlace] = useState({ alignRight: false, up: false });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!panel) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setPanel(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [panel]);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>, next: Exclude<Panel, null>, width: number, height: number) => {
    if (panel !== next) {
      const box = e.currentTarget.getBoundingClientRect();
      const frame = scrollParent(e.currentTarget)?.getBoundingClientRect();
      setPlace({
        alignRight: !!mine || box.left + width > Math.min(frame?.right ?? window.innerWidth, window.innerWidth),
        up: box.bottom + height + 8 > Math.min(frame?.bottom ?? window.innerHeight, window.innerHeight),
      });
    }
    setPanel(panel === next ? null : next);
  };

  const pick = (emoji: string) => {
    setPanel(null);
    onReact?.(emoji);
  };

  const reply = items.find((item) => item.label === 'Trả lời');
  const reveal = !panel && 'md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100';
  const popover = cn(
    'absolute z-20 rounded-block border border-slate-200 bg-white shadow-lg',
    place.alignRight ? 'right-0' : 'left-0',
    place.up ? 'bottom-full mb-1' : 'top-full mt-1',
    // Bung ra từ góc gần nút
    place.alignRight ? (place.up ? 'origin-bottom-right' : 'origin-top-right') : place.up ? 'origin-bottom-left' : 'origin-top-left',
  );
  const pop = { initial: { opacity: 0, scale: 0.85 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9, transition: { duration: 0.1 } }, transition: { type: 'spring', stiffness: 600, damping: 30 } } as const;
  return (
    <div ref={ref} className={cn('flex flex-none items-center self-center transition-opacity max-md:hidden', reveal)}>
      {onReact && (
        <span className="relative">
          <button
            type="button"
            aria-label="Thả cảm xúc"
            aria-expanded={panel === 'emoji'}
            onClick={(e) => toggle(e, 'emoji', EMOJI_WIDTH, 52)}
            className={BTN}
          >
            <Smile size={16} />
          </button>
          <AnimatePresence>
            {panel === 'emoji' && (
              <motion.div {...pop} className={cn(popover, 'p-1')}>
                <EmojiRow mine={myReaction} onPick={pick} />
              </motion.div>
            )}
          </AnimatePresence>
        </span>
      )}
      {reply && (
        <button type="button" aria-label="Trả lời tin này" onClick={reply.onClick} className={BTN}>
          <Reply size={16} />
        </button>
      )}
      <span className="relative">
        <button
          type="button"
          aria-label="Tùy chọn tin nhắn"
          aria-expanded={panel === 'menu'}
          onClick={(e) => toggle(e, 'menu', MENU_WIDTH, items.length * 36 + (0) + 8)}
          className={BTN}
        >
          <MoreVertical size={16} />
        </button>
        <AnimatePresence>
          {panel === 'menu' && (
          <motion.ul {...pop} role="menu" className={cn(popover, 'w-44 overflow-hidden py-1')}>
            {items.map((item) => (
              <li key={item.label} role="none">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPanel(null);
                    item.onClick();
                  }}
                  className={cn(
                    'flex min-h-9 w-full items-center gap-2 px-3 text-left text-sm',
                    item.danger ? 'text-red-600 active:bg-red-50 md:hover:bg-red-50' : 'text-slate-700 active:bg-slate-50 md:hover:bg-slate-50',
                  )}
                >
                  {item.icon && <span className="flex-none">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            ))}
          </motion.ul>
          )}
        </AnimatePresence>
      </span>
    </div>
  );
}
