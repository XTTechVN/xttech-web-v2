'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

export interface MessageMenuHandle {
  /** Mở menu ngay tại con trỏ (chuột phải vào tin) */
  openAt: (x: number, y: number) => void;
}

interface Props {
  ref?: React.Ref<MessageMenuHandle>;
  items: MessageMenuItem[];
  /** Có thì hiện nút thả cảm xúc; `myReaction` là cảm xúc mình đang chọn */
  onReact?: (emoji: string) => void;
  myReaction?: string;
  /** Tin của mình nằm sát mép phải: bảng mở lệch sang trái (vào chỗ trống), không đè lên tin */
  mine?: boolean;
}

type Panel = 'menu' | 'emoji' | 'point' | null;

const BTN =
  'inline-flex size-8 items-center justify-center rounded-full text-slate-500 transition md:hover:bg-slate-100';

/**
 * Thanh công cụ cạnh tin cho máy tính, giống Messenger: thả cảm xúc, trả lời, ⋮, chỉ hiện khi rê chuột vào tin. Điện thoại (dưới 768px) ẩn thanh này và dùng bấm giữ (MessageActionSheet).
 * Bảng mở ngay dưới nút (hoặc trên nút nếu sát đáy), canh theo nút và đổi bên nếu sẽ tràn khỏi khung tin.
 */
export function MessageMenu({ ref: handle, items, onReact, myReaction, mine }: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const [place, setPlace] = useState({ alignRight: false, up: false });
  const ref = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<{ left: number; top: number; up: boolean } | null>(null);
  const pointRef = useRef<HTMLUListElement>(null);
  const menuHeight = items.length * 36 + 8;

  useImperativeHandle(handle, () => ({
    openAt: (x, y) => {
      // Sát mép phải/đáy cửa sổ thì bung ngược lại về phía trong
      const flipX = x + MENU_WIDTH > window.innerWidth;
      const flipY = y + menuHeight > window.innerHeight;
      setPoint({
        left: flipX ? Math.max(8, x - MENU_WIDTH) : x,
        top: flipY ? Math.max(8, y - menuHeight) : y,
        up: flipY,
      });
      setPanel('point');
    },
  }), [menuHeight]);

  useEffect(() => {
    if (!panel) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      const target = e.target as Node;
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(target) && !pointRef.current?.contains(target)) setPanel(null);
    };
    // Menu tại con trỏ đứng yên trên màn hình: cuộn hay đổi cỡ cửa sổ thì đóng
    const dismiss = () => setPanel(null);
    if (panel === 'point') {
      window.addEventListener('wheel', dismiss);
      window.addEventListener('resize', dismiss);
    }
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
      window.removeEventListener('wheel', dismiss);
      window.removeEventListener('resize', dismiss);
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
  );
  // Chỉ mờ dần + trượt vài px từ phía nút/con trỏ. Không dùng scale (và lò xo nảy): chữ sẽ đổi cỡ, nhìn bị giật.
  const pop = (up: boolean) =>
    ({
      initial: { opacity: 0, y: up ? 6 : -6 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, transition: { duration: 0.1 } },
      transition: { duration: 0.14, ease: 'easeOut' },
    }) as const;
  const list = items.map((item) => (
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
  ));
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
              <motion.div {...pop(place.up)} className={cn(popover, 'p-1')}>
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
          onClick={(e) => toggle(e, 'menu', MENU_WIDTH, menuHeight)}
          className={BTN}
        >
          <MoreVertical size={16} />
        </button>
        <AnimatePresence>
          {panel === 'menu' && (
          <motion.ul {...pop(place.up)} role="menu" className={cn(popover, 'w-44 overflow-hidden py-1')}>
            {list}
          </motion.ul>
          )}
        </AnimatePresence>
      </span>
      {/* Chỉ tạo portal sau lần chuột phải đầu tiên; giữ lại để có hiệu ứng đóng */}
      {point &&
        createPortal(
          <AnimatePresence>
            {panel === 'point' && (
              <motion.ul
                // Chuột phải chỗ khác trên cùng tin: bung lại tại chỗ mới
                key={`${point.left}:${point.top}`}
                {...pop(point.up)}
                ref={pointRef}
                role="menu"
                style={{ left: point.left, top: point.top }}
                onContextMenu={(e) => e.preventDefault()}
                className="fixed z-50 w-44 overflow-hidden rounded-block border border-slate-200 bg-white py-1 shadow-lg"
              >
                {list}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
