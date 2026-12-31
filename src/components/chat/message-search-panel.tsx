'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Avatar } from '@/components';
import { IconAction, Select } from '@/components-remake';
import { isTopLayer, popLayer, pushLayer } from '@/components-remake/layers';
import { fold } from '@/utils/chat-rich';
import type { ChatMessageView } from '@/types';
import { DATE_RANGES } from './media-archive';
import { INFO_BODY, INFO_HEADING, INFO_META, INFO_TITLE } from './info-type';

const PAGE = 20;
const SNIPPET_LEAD = 30;

export interface SearchSender {
  value: string;
  label: string;
  avatar?: string;
}

const textOf = (m: ChatMessageView) => {
  const body = m.file ? `[Tệp] ${m.file.name}` : /https?:\/\//.test(m.text ?? '') ? `[Link] ${m.text}` : (m.text ?? '');
  return `${body}${m.project ? ` ${m.project.code} ${m.project.name}` : ''}`.replace(/\s+/g, ' ').normalize('NFC');
};

/** Đoạn trích quanh chỗ khớp đầu tiên, tô chỗ khớp */
function Snippet({ text, query }: { text: string; query: string }) {
  const needle = fold(query.trim());
  const folded = fold(text);
  // Bỏ dấu chữ Việt dạng dựng sẵn giữ nguyên độ dài; ký tự lạ làm lệch thì thôi tô
  const at = folded.length === text.length && needle ? folded.indexOf(needle) : -1;
  if (at < 0) return text;
  const from = Math.max(0, at - SNIPPET_LEAD);
  return (
    <>
      {from > 0 && '… '}
      {text.slice(from, at)}
      <mark className="bg-transparent font-medium text-primary">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

const ago = (iso: string, now: number) => {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return minutes < 1 ? 'Vừa xong' : `${minutes} phút`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ`;
  const d = new Date(iso);
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : `/${d.getFullYear()}`;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}${year}`;
};

interface Props {
  query: string;
  onQuery: (value: string) => void;
  /** Kết quả khớp từ khóa, mới nhất trước */
  results: ChatMessageView[];
  /** Còn đang quét tin cũ, hoặc đang chờ gõ xong */
  searching: boolean;
  senders: SearchSender[];
  now: number;
  onPick: (messageId: number) => void;
  onClose: () => void;
}

/** Cột "Tìm kiếm trong trò chuyện" (kiểu Zalo): ô tìm, lọc người gửi và ngày gửi, danh sách tin khớp */
export function MessageSearchPanel({ query, onQuery, results, searching, senders, now, onPick, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sender, setSender] = useState('');
  const [range, setRange] = useState({ days: '', since: 0 });
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState<number | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Một lớp nổi riêng: Esc và Back chỉ đóng cột tìm kiếm
  useEffect(() => {
    inputRef.current?.focus();
    const layer = pushLayer(() => onCloseRef.current());
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopLayer(layer) && onCloseRef.current();
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      popLayer(layer);
    };
  }, []);

  const typed = !!query.trim();
  const shown = results.filter((m) => (!sender || m.senderId === sender) && (!range.since || Date.parse(m.createdAt) >= range.since));
  const senderOf = new Map(senders.map((s) => [s.value, s]));

  return (
    <div role="search" className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex min-h-14 flex-none items-center gap-1 border-b border-slate-200 pl-4 pr-2">
        <h2 className={`min-w-0 flex-1 truncate text-slate-900 ${INFO_TITLE}`}>Tìm kiếm trong trò chuyện</h2>
        <IconAction label="Đóng tìm kiếm" onClick={onClose} className="size-10 text-slate-600">
          <X size={20} />
        </IconAction>
      </header>
      <div className="flex flex-none flex-col gap-2 px-3 py-3">
        <div className="flex h-11 items-center gap-2 rounded-control border border-slate-300 px-3 focus-within:border-primary md:h-9">
          <Search size={16} strokeWidth={1.5} aria-hidden className="flex-none text-slate-500" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => {
              setLimit(PAGE);
              onQuery(e.target.value);
            }}
            aria-label="Tìm trong cuộc trò chuyện"
            placeholder="Nhập từ khóa"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 md:text-[13px]"
          />
          {query && (
            <button type="button" onClick={() => onQuery('')} className="-mr-1 min-h-9 flex-none cursor-pointer px-1 text-[11px] text-slate-500 md:min-h-7">
              Xóa
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select label="Người gửi" labelClassName="sr-only" placeholder="Người gửi" clearLabel="Tất cả" value={sender} options={senders} onChange={setSender} />
          <Select
            label="Ngày gửi"
            labelClassName="sr-only"
            placeholder="Ngày gửi"
            clearLabel="Tất cả"
            value={range.days}
            options={DATE_RANGES}
            // Mốc thời gian tính lúc chọn, không tính trong lúc render
            onChange={(days) => setRange({ days, since: days ? Date.now() - Number(days) * 86_400_000 : 0 })}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border-t-[6px] border-slate-100 px-2 pb-4">
        {typed && shown.length > 0 && <h3 className={`px-2 pb-1 pt-3 text-slate-900 ${INFO_HEADING}`}>Tin nhắn</h3>}
        {typed && (
          <ul className="flex flex-col">
            {shown.slice(0, limit).map((m) => {
              const who = senderOf.get(m.senderId);
              const name = who?.label ?? 'Người dùng';
              return (
                <li key={m.id} className="border-b border-slate-100 last:border-0">
                  <button
                    type="button"
                    aria-current={picked === m.id || undefined}
                    onClick={() => {
                      setPicked(m.id);
                      onPick(m.id);
                    }}
                    className="flex w-full cursor-pointer items-start gap-3 rounded-control px-2 py-2.5 text-left active:bg-slate-100 aria-[current]:bg-primary/10 md:hover:bg-slate-50"
                  >
                    <Avatar src={who?.avatar} name={name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={`min-w-0 flex-1 truncate text-slate-500 ${INFO_META}`}>{name}</span>
                        <span className={`flex-none tabular-nums text-slate-400 ${INFO_META}`}>{ago(m.createdAt, now)}</span>
                      </span>
                      <span className={`mt-0.5 line-clamp-2 break-words text-slate-900 ${INFO_BODY}`}>
                        <Snippet text={textOf(m)} query={query} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {typed && shown.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE)}
            className={`mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-control bg-slate-100 text-slate-700 active:bg-slate-200 md:min-h-9 md:hover:bg-slate-200 ${INFO_BODY}`}
          >
            Xem thêm
          </button>
        )}
        <p role="status" className={`px-4 pt-3 text-center text-slate-500 ${INFO_META}`}>
          {!typed ? 'Nhập từ khóa để tìm tin nhắn.' : searching ? 'Đang tìm trong các tin cũ hơn…' : shown.length === 0 ? 'Không có kết quả.' : ''}
        </p>
      </div>
    </div>
  );
}
