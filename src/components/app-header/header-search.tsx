'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { usePageTransition } from '@/contexts';
import { includesSearchText } from '@/utils';
import { cn } from '@/utils/cn';
import type { SidebarSectionProps } from '@/components/sidebar';

interface Props {
  /** Menu đã lọc theo quyền (cùng nguồn với sidebar) */
  sections: SidebarSectionProps[];
}

interface Result {
  id: string;
  label: string;
  href: string;
  section?: string;
  icon?: React.ReactNode;
}

const LISTBOX_ID = 'header-search-results';

// Hiện ⌘K trên Mac, Ctrl K nơi khác; phía server luôn là Ctrl để không lệch khi hydrate
const subscribeNone = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

// Ô tìm chức năng trên thanh đầu: gõ tên mục menu (không cần dấu) rồi Enter để mở; Ctrl+K / ⌘K để focus
export function HeaderSearch({ sections }: Props) {
  const { navigateTo } = usePageTransition();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const mac = React.useSyncExternalStore(subscribeNone, isMac, () => false);

  const results = React.useMemo<Result[]>(() => {
    if (!query.trim()) return [];
    return sections.flatMap((sec) =>
      sec.items
        .filter((item) => item.href && !item.disabled && includesSearchText(item.label, query))
        .map((item) => ({ id: item.id, label: item.label, href: item.href as string, section: sec.title, icon: item.icon })),
    );
  }, [sections, query]);

  const showList = open && query.trim() !== '';

  // Ctrl+K / ⌘K ở bất kỳ đâu trong trang: focus ô tìm kiếm (chặn mặc định của trình duyệt)
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Bấm ra ngoài thì đóng danh sách
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Giữ mục đang chọn trong vùng nhìn thấy khi đi bằng phím mũi tên
  React.useEffect(() => {
    if (!showList) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, showList]);

  const select = (r: Result) => {
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
    navigateTo(r.href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (query) setQuery('');
      else inputRef.current?.blur();
      setOpen(false);
      return;
    }
    if (!showList || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const r = results[Math.min(activeIndex, results.length - 1)];
      if (r) select(r);
    }
  };

  return (
    <div ref={rootRef} className="relative w-full max-w-xs">
      <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Tìm chức năng"
        aria-expanded={showList}
        aria-controls={LISTBOX_ID}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[activeIndex] ? `${LISTBOX_ID}-${results[activeIndex].id}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={query}
        placeholder="Tìm kiếm..."
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="peer h-8 w-full rounded-control border border-slate-200 bg-white pl-8 pr-14 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition hover:border-slate-300 focus:border-primary focus:ring-1 focus:ring-primary/30"
      />
      {!query && (
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 font-mono text-[11px] leading-5 text-slate-500 peer-focus:hidden">
          {mac ? '⌘K' : 'Ctrl K'}
        </kbd>
      )}

      {showList && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 overflow-hidden rounded-control border border-slate-200 bg-white shadow-lg">
          {results.length > 0 ? (
            <ul ref={listRef} id={LISTBOX_ID} role="listbox" aria-label="Kết quả tìm kiếm" className="max-h-80 overflow-y-auto p-1">
              {results.map((r, i) => (
                <li
                  key={r.id}
                  id={`${LISTBOX_ID}-${r.id}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === activeIndex}
                  // Giữ focus ở ô nhập để không đóng danh sách trước khi click xong
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => select(r)}
                  className={cn('flex cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-2 text-sm', i === activeIndex ? 'bg-primary/5 text-primary' : 'text-slate-700')}
                >
                  {r.icon && <span className="flex-none text-slate-500">{r.icon}</span>}
                  <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
                  {r.section && <span className="flex-none truncate text-xs text-slate-400">{r.section}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p id={LISTBOX_ID} className="px-3 py-4 text-center text-sm text-slate-500">
              Không tìm thấy chức năng nào cho &quot;{query.trim()}&quot;
            </p>
          )}
        </div>
      )}
    </div>
  );
}
