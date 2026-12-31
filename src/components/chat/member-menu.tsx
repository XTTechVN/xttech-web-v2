'use client';

import { useEffect, useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { cn } from '@/utils/cn';
import { INFO_META } from './info-type';

export interface MemberMenuItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
  /** Có thì khóa mục và hiện lý do */
  disabledReason?: string;
}

/** Nút ⋮ cạnh một thành viên: mở danh sách thao tác (đặt phó nhóm, chuyển quyền, bớt). Esc hoặc bấm ra ngoài thì đóng */
export function MemberMenu({ label, items }: { label: string; items: MemberMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // chỉ đóng lớp trên cùng
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  if (items.length === 0) return null;
  return (
    <div ref={ref} className="relative flex-none">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:size-9 md:hover:bg-slate-100"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 top-full z-20 mt-1 w-56 rounded-block border border-slate-200 bg-white py-1 shadow-lg">
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                disabled={!!item.disabledReason}
                title={item.disabledReason}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={cn(
                  'flex min-h-11 w-full cursor-pointer flex-col justify-center px-3 text-left text-[13px] transition disabled:cursor-not-allowed disabled:opacity-50 md:min-h-9 md:hover:bg-slate-50',
                  item.danger ? 'text-red-600' : 'text-slate-800',
                )}
              >
                {item.label}
                {item.disabledReason && <span className={`text-slate-500 ${INFO_META}`}>{item.disabledReason}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
