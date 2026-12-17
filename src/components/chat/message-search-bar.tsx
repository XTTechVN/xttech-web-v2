'use client';

import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { IconAction } from '@/components-remake';

interface Props {
  query: string;
  onQuery: (value: string) => void;
  /** Số kết quả và vị trí đang xem (0 = mới nhất) */
  total: number;
  index: number;
  scanning: boolean;
  /** Từ khóa đã nhập nhưng chưa tìm xong (đang chờ gõ xong) */
  pending: boolean;
  onOlder: () => void;
  onNewer: () => void;
  onClose: () => void;
}

/** Thanh tìm tin trong cuộc trò chuyện: Enter = tin cũ hơn, Shift+Enter = tin mới hơn, Esc đóng */
export function MessageSearchBar({ query, onQuery, total, index, scanning, pending, onOlder, onNewer, onClose }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const status = !query.trim() ? '' : total > 0 ? `${index + 1}/${total}` : pending || scanning ? 'Đang tìm…' : 'Không có kết quả';

  return (
    <div role="search" className="flex flex-none items-center gap-0.5 border-b border-slate-200 bg-white px-2 py-1.5 md:px-4">
      <div className="relative min-w-0 flex-1">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          ref={ref}
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              onClose();
            } else if (e.key === 'Enter') {
              e.preventDefault();
              (e.shiftKey ? onNewer : onOlder)();
            }
          }}
          placeholder="Tìm tin nhắn"
          aria-label="Tìm trong cuộc trò chuyện"
          className="h-11 w-full rounded-control border border-slate-300 bg-white pl-9 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-primary focus:ring-1 focus:ring-primary/30 md:h-10 md:text-sm"
        />
      </div>
      {/* Chỉ chiếm chỗ khi có chữ, để ô nhập không bị bóp hẹp trên điện thoại */}
      <span role="status" className={status ? 'flex-none whitespace-nowrap px-1 text-center text-xs tabular-nums text-slate-500' : 'sr-only'}>
        {status}
      </span>
      <IconAction label="Tin cũ hơn" onClick={onOlder} disabled={index >= total - 1} className="size-9 text-primary">
        <ChevronUp size={20} />
      </IconAction>
      <IconAction label="Tin mới hơn" onClick={onNewer} disabled={index <= 0} className="size-9 text-primary">
        <ChevronDown size={20} />
      </IconAction>
      <IconAction label="Đóng tìm kiếm" onClick={onClose} className="size-9 text-slate-600">
        <X size={20} />
      </IconAction>
    </div>
  );
}
