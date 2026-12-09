'use client';

import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Reply, Smile } from 'lucide-react';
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
}

type Panel = 'menu' | 'emoji' | null;

const BTN =
  'inline-flex size-9 items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:size-8 md:hover:bg-slate-100';

/**
 * Thanh công cụ cạnh tin, giống Messenger: thả cảm xúc, trả lời, ⋮. Từ 768px chỉ hiện khi rê chuột vào tin.
 * Bảng mở ngay dưới nút (hoặc trên nút nếu sát đáy), canh theo nút và đổi bên nếu sẽ tràn khỏi khung tin.
 */
export function MessageMenu({ items, onReact, myReaction }: Props) {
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
        alignRight: box.left + width > Math.min(frame?.right ?? window.innerWidth, window.innerWidth),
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
  return (
    <div ref={ref} className={cn('flex flex-none items-center self-center transition-opacity', reveal)}>
      {onReact && (
        <span className="relative max-md:hidden">
          <button
            type="button"
            aria-label="Thả cảm xúc"
            aria-expanded={panel === 'emoji'}
            onClick={(e) => toggle(e, 'emoji', EMOJI_WIDTH, 52)}
            className={BTN}
          >
            <Smile size={16} />
          </button>
          {panel === 'emoji' && <EmojiRow mine={myReaction} onPick={pick} className={cn(popover, 'p-1')} />}
        </span>
      )}
      {reply && (
        <button type="button" aria-label="Trả lời tin này" onClick={reply.onClick} className={cn(BTN, 'max-md:hidden')}>
          <Reply size={16} />
        </button>
      )}
      <span className="relative">
        <button
          type="button"
          aria-label="Tùy chọn tin nhắn"
          aria-expanded={panel === 'menu'}
          onClick={(e) => toggle(e, 'menu', MENU_WIDTH, items.length * 44 + (onReact ? 52 : 0) + 8)}
          className={BTN}
        >
          <MoreVertical size={16} />
        </button>
        {panel === 'menu' && (
          <ul role="menu" className={cn(popover, 'w-44 overflow-hidden py-1', onReact && 'w-60 md:w-44')}>
            {onReact && (
              <li role="none" className="px-1 pb-1 md:hidden">
                <EmojiRow mine={myReaction} onPick={pick} className="justify-between" />
              </li>
            )}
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
                    'flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm md:min-h-9',
                    item.danger ? 'text-red-600 active:bg-red-50 md:hover:bg-red-50' : 'text-slate-700 active:bg-slate-50 md:hover:bg-slate-50',
                  )}
                >
                  {item.icon && <span className="flex-none">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </span>
    </div>
  );
}
