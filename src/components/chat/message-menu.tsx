'use client';

import { useEffect, useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface MessageMenuItem {
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

/** Nút ⋮ cạnh tin của mình. Menu trải theo mép phải của dòng tin (không theo nút) nên không bao giờ tràn ra ngoài khung hẹp */
export function MessageMenu({ items }: { items: MessageMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={ref} className="flex-none self-center">
      <button
        type="button"
        aria-label="Tùy chọn tin nhắn"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:size-8 md:hover:bg-slate-100',
          !open && 'md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100',
        )}
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-block border border-slate-200 bg-white py-1 shadow-lg">
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={cn('flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm md:min-h-9', item.danger ? 'text-red-600 active:bg-red-50 md:hover:bg-red-50' : 'text-slate-700 active:bg-slate-50 md:hover:bg-slate-50')}
              >
                {item.icon && <span className="flex-none">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
