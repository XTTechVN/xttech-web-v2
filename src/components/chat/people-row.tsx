'use client';

import { useState, type ReactNode } from 'react';
import { ChevronRight, Search, Users } from 'lucide-react';
import { fold } from '@/utils/chat-rich';
import { InfoSubPanel } from './info-subpanel';
import { INFO_BODY, INFO_HEADING } from './info-type';

interface Props {
  /** Dòng ở cột thông tin, vd "4 thành viên" */
  label: string;
  /** Tiêu đề màn danh sách, vd "Thành viên" */
  title: string;
  /** Vẽ danh sách; `matches` cho biết một tên có khớp ô tìm kiếm không */
  children: (matches: (name: string) => boolean) => ReactNode;
}

/** Dòng "N người" kiểu Zalo: bấm thì mở màn danh sách có ô tìm kiếm */
export function PeopleRow({ label, title, children }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const needle = fold(query.trim());
  const matches = (name: string) => fold(name).includes(needle);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('');
          setOpen(true);
        }}
        className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control text-left text-slate-700 transition active:bg-slate-100 md:hover:bg-slate-50 ${INFO_BODY}`}
      >
        <Users size={18} strokeWidth={1.5} aria-hidden className="flex-none text-slate-500" />
        <span className="min-w-0 flex-1">{label}</span>
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden className="flex-none text-slate-400" />
      </button>
      <InfoSubPanel open={open} onClose={() => setOpen(false)} title={title}>
        <h3 className={`pb-2 pt-3 text-slate-900 ${INFO_HEADING}`}>Danh sách {label}</h3>
        <label className="mb-2 flex h-10 items-center gap-2 rounded-full border border-slate-200 px-3 md:h-9">
          <Search size={15} strokeWidth={1.5} aria-hidden className="flex-none text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Tìm theo tên"
            placeholder="Tìm theo tên"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>
        {children(matches)}
      </InfoSubPanel>
    </>
  );
}
