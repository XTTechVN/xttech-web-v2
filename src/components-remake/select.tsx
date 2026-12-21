'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { cn } from '@/utils/cn';
import { includesSearchText } from '@/utils/string';
import { Drawer } from './drawer';
import { SideDrawer } from './side-drawer';
import { DrawerBody, DrawerHeader } from './drawer-parts';
import { isTopLayer, popLayer, pushLayer } from './layers';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  /** Hình nhỏ đứng trước nhãn (logo, avatar) */
  icon?: ReactNode;
}

interface SelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  /** Thêm dòng đầu để bỏ chọn (giá trị rỗng) */
  clearLabel?: string;
  /** Từ 768px chọn trong drawer con thay vì menu thả xuống (chỉ dùng bên trong một Drawer); điện thoại luôn là ngăn kéo từ đáy */
  side?: boolean;
  /** Hiện ô tìm trong danh sách; mặc định tự bật khi có hơn 10 lựa chọn */
  searchable?: boolean;
  /** Lớp CSS thêm cho nhãn, ví dụ ẩn nhãn khi ô nằm trong bảng */
  labelClassName?: string;
  /** Lớp CSS thêm cho ô chọn, ví dụ hạ chiều cao trong thanh công cụ gọn */
  triggerClassName?: string;
  /** Từ 768px: menu rộng tối thiểu (px) khi ô hẹp, vẫn nằm trong màn hình */
  menuMinWidth?: number;
  /** Lựa chọn hành động luôn hiện dưới danh sách, không bị ô tìm lọc mất (ví dụ "+ Thêm mới"); chọn thì gọi `onChange` với `value` của nó */
  pinned?: SelectOption[];
  /** Từ 768px: chiều cao tối đa của menu thả xuống (px); luôn bị giới hạn trong phần còn trống của màn hình */
  menuMaxHeight?: number;
}

const MENU_MAX = 240;
const SEARCH_AFTER = 10;

function OptionList({ options, value, onPick }: { options: SelectOption[]; value: string; onPick: (v: string) => void }) {
  return (
    <ul role="listbox">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <li key={o.value} role="option" aria-selected={on}>
            <button
              type="button"
              onClick={() => onPick(o.value)}
              className={cn(
                'flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 text-left text-sm active:bg-slate-100 md:min-h-10 md:hover:bg-slate-50',
                on ? 'font-medium text-primary' : 'text-slate-700',
              )}
            >
              {o.icon}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{o.label}</span>
                {o.hint && <span className="block truncate text-xs font-normal text-slate-500">{o.hint}</span>}
              </span>
              {on && <Check size={16} className="flex-none" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// Danh sách lựa chọn, có ô tìm (bỏ dấu, không phân biệt hoa thường) khi `searchable`; Enter chọn dòng đầu
function Options({ options, value, onPick, searchable, focusSearch, pinned }: { options: SelectOption[]; value: string; onPick: (v: string) => void; searchable: boolean; focusSearch?: boolean; pinned?: SelectOption[] }) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => (q.trim() ? options.filter((o) => includesSearchText(o.label, q) || includesSearchText(o.hint, q)) : options), [options, q]);

  useEffect(() => {
    if (!searchable || !focusSearch) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [searchable, focusSearch]);

  return (
    <>
      {searchable && (
        <div className="sticky top-0 z-10 border-b border-slate-100 bg-white p-2">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                if (shown[0]) onPick(shown[0].value);
              }}
              placeholder="Tìm..."
              aria-label="Tìm trong danh sách"
              className="h-10 w-full rounded-control border border-slate-200 bg-white pl-9 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-primary focus:ring-1 focus:ring-primary/30 md:h-9 md:text-sm"
            />
          </div>
        </div>
      )}
      {shown.length === 0 ? (
        <p className="px-3 py-2 text-sm text-slate-500">{options.length === 0 ? 'Không có lựa chọn nào' : 'Không tìm thấy kết quả'}</p>
      ) : (
        <OptionList options={shown} value={value} onPick={onPick} />
      )}
      {pinned && pinned.length > 0 && (
        <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white shadow-[0_-4px_8px_-6px_rgba(15,23,42,0.25)]">
          <OptionList options={pinned} value="" onPick={onPick} />
        </div>
      )}
    </>
  );
}

// Ô chọn: từ 768px mở menu thả xuống ngay dưới ô; điện thoại mở ngăn kéo từ đáy.
export function Select({ label, value, options, onChange, placeholder = 'Chọn...', loading, disabled, clearLabel, side, searchable, labelClassName, triggerClassName, menuMinWidth, pinned, menuMaxHeight }: SelectProps) {
  const [open, setOpen] = useState<'menu' | 'sheet' | 'side' | null>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, up: false, max: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const all = clearLabel ? [{ value: '', label: clearLabel }, ...options] : options;
  const current = options.find((o) => o.value === value);
  const canSearch = searchable ?? options.length > SEARCH_AFTER;

  const show = () => {
    const el = triggerRef.current;
    if (!el) return;
    const desktop = window.matchMedia('(min-width: 768px)').matches;
    if (!desktop) return setOpen('sheet');
    if (side) return setOpen('side');
    const r = el.getBoundingClientRect();
    const wanted = menuMaxHeight ?? MENU_MAX;
    const below = window.innerHeight - r.bottom - 12;
    const up = below < Math.min(wanted, MENU_MAX) && r.top > below;
    const max = Math.max(MENU_MAX, Math.min(wanted, up ? r.top - 12 : below));
    const width = Math.max(r.width, menuMinWidth ?? 0);
    const left = menuMinWidth ? Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) : r.left;
    setPos({ top: up ? r.top - 4 : r.bottom + 4, left, width, up, max: menuMaxHeight ? max : 0 });
    setOpen('menu');
  };

  const pick = (v: string) => {
    setOpen(null);
    if (v !== value) onChange(v);
  };

  useEffect(() => {
    if (open !== 'menu') return;
    const layer = pushLayer();
    const close = () => setOpen(null);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopLayer(layer) && close();
    // Vùng `data-scroll-isolated` (khung nhỏ APEX tự cuộn khi đang trả lời) không làm đóng menu
    const onScroll = (e: Event) => {
      const t = e.target;
      if (menuRef.current?.contains(t as Node) || (t instanceof Element && t.closest('[data-scroll-isolated]'))) return;
      close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      popLayer(layer);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  return (
    <div className="flex flex-col gap-1.5">
      <span className={cn('text-xs font-medium text-slate-500', labelClassName)}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={open !== null}
        onClick={show}
        className={cn(
          'flex h-11 w-full cursor-pointer items-center gap-2 rounded-control border px-3 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-60 md:h-10',
          open ? 'border-primary bg-white ring-2 ring-primary/20' : 'border-transparent bg-slate-100 md:hover:bg-slate-200/70',
          triggerClassName,
        )}
      >
        {!loading && current?.icon}
        <span className={cn('min-w-0 flex-1 truncate', current ? 'text-slate-900' : 'text-slate-400')}>
          {loading ? 'Đang tải...' : (current?.label ?? placeholder)}
        </span>
        {side ? (
          <ChevronRight size={16} className="flex-none text-slate-400" />
        ) : (
          <ChevronDown size={16} className={cn('flex-none text-slate-400 transition-transform', open === 'menu' && 'rotate-180')} />
        )}
      </button>

      {open === 'menu' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: pos.top, left: pos.left, width: pos.width, transform: pos.up ? 'translateY(-100%)' : undefined, ...(pos.max ? { maxHeight: pos.max } : {}) }}
            className={cn('fixed z-[60] overflow-y-auto rounded-control border border-slate-200 bg-white shadow-lg', canSearch ? 'max-h-72' : 'max-h-60 py-1')}
          >
            <Options options={all} value={value} onPick={pick} searchable={canSearch} focusSearch pinned={pinned} />
          </div>,
          document.body,
        )}

      <SideDrawer isOpen={open === 'side'} onClose={() => setOpen(null)} label={label}>
        <DrawerHeader compact title={label} onClose={() => setOpen(null)} />
        <DrawerBody>
          <Options options={all} value={value} onPick={pick} searchable={canSearch} focusSearch pinned={pinned} />
        </DrawerBody>
      </SideDrawer>

      <Drawer sheet isOpen={open === 'sheet'} onClose={() => setOpen(null)} label={label}>
        <DrawerHeader compact title={label} onClose={() => setOpen(null)} />
        <DrawerBody>
          <Options options={all} value={value} onPick={pick} searchable={canSearch} pinned={pinned} />
        </DrawerBody>
      </Drawer>
    </div>
  );
}
