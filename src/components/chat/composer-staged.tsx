'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, Pencil, Play, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { CHAT_FILE_MAX_BYTES, isImageMime, isVideoMime } from '@/utils/chat-file';
import { isEditableImage } from '@/utils/chat-image';

export const MAX_STAGED = 10;

export type Staged = { id: number; file: File; url: string | null; percent: number; state: 'idle' | 'sending' | 'error' };

/** Tệp đã chọn nhưng chưa gửi: ảnh có đường dẫn xem trước (object URL), thu hồi khi bỏ hoặc đóng khung */
export function useStagedFiles(maxBytes: number = CHAT_FILE_MAX_BYTES) {
  const [items, setItems] = useState<Staged[]>([]);
  const [error, setError] = useState('');
  const nextId = useRef(1);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  });

  useEffect(() => () => itemsRef.current.forEach((s) => s.url && URL.revokeObjectURL(s.url)), []);

  /** Thêm tệp vào hàng chờ; trả về các mục thực sự được thêm (bỏ tệp quá lớn / quá số lượng) */
  const add = (files: File[]): Staged[] => {
    const room = MAX_STAGED - itemsRef.current.length;
    const accepted = files.filter((f) => f.size <= maxBytes);
    const messages: string[] = [];
    if (accepted.length < files.length) messages.push(`Có tệp quá lớn (tối đa ${Math.ceil(maxBytes / 1024 / 1024)}MB) nên đã bỏ qua.`);
    if (accepted.length > room) messages.push(`Mỗi lần gửi tối đa ${MAX_STAGED} tệp.`);
    setError(messages.join(' '));
    const added = accepted.slice(0, Math.max(room, 0)).map<Staged>((file) => ({
      id: nextId.current++,
      file,
      url: isImageMime(file.type) || isVideoMime(file.type) ? URL.createObjectURL(file) : null,
      percent: 0,
      state: 'idle',
    }));
    if (added.length) setItems((list) => [...list, ...added]);
    return added;
  };

  const remove = (id: number) => {
    const url = itemsRef.current.find((s) => s.id === id)?.url;
    if (url) URL.revokeObjectURL(url);
    setItems((list) => list.filter((s) => s.id !== id));
  };

  /** Thay tệp bằng bản đã chỉnh sửa (ảnh), cập nhật ảnh xem trước */
  const replace = (id: number, file: File) => {
    const old = itemsRef.current.find((s) => s.id === id)?.url;
    if (old) URL.revokeObjectURL(old);
    setItems((list) => list.map((s) => (s.id === id ? { ...s, file, url: URL.createObjectURL(file) } : s)));
  };

  const patch = (id: number, data: Partial<Staged>) => setItems((list) => list.map((s) => (s.id === id ? { ...s, ...data } : s)));

  return { items, error, clearError: () => setError(''), add, remove, replace, patch };
}

interface StripProps {
  items: Staged[];
  onRemove: (id: number) => void;
  /** Có thì ảnh sửa được hiện nút bút chì mở trình sửa ảnh */
  onEdit?: (id: number) => void;
}

/** Dải xem trước phía trên ô nhập: bấm X để bỏ trước khi gửi (đang gửi thì X là hủy) */
export function StagedStrip({ items, onRemove, onEdit }: StripProps) {
  if (items.length === 0) return null;
  return (
    <ul aria-label="Tệp chờ gửi" className="flex gap-2 overflow-x-auto pb-2 pt-1">
      {items.map((s) => (
        <li
          key={s.id}
          className={cn(
            'relative flex-none overflow-hidden rounded-block bg-slate-100',
            s.url ? 'size-16 md:size-20' : 'flex h-16 w-44 items-center gap-2 px-2 md:h-20',
            s.state === 'error' && 'ring-2 ring-red-500',
          )}
        >
          {s.url ? (
            isVideoMime(s.file.type) ? (
              <>
                <video src={s.url} muted preload="metadata" aria-label={s.file.name} className="size-full object-cover" />
                <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
                  <Play size={18} className="fill-white text-white" />
                </span>
              </>
            ) : (
              onEdit && s.state === 'idle' && isEditableImage(s.file.type) ? (
                <button type="button" onClick={() => onEdit(s.id)} aria-label={`Chỉnh sửa ${s.file.name}`} className="block size-full">
                  <img src={s.url} alt={s.file.name} className="size-full object-cover" />
                </button>
              ) : (
                <img src={s.url} alt={s.file.name} className="size-full object-cover" />
              )
            )
          ) : (
            <>
              <FileText size={20} aria-hidden className="flex-none text-primary" />
              <span className="min-w-0 truncate pr-5 text-sm text-slate-900">{s.file.name}</span>
            </>
          )}
          {s.state === 'sending' && (
            <span role="status" aria-label={`Đang tải lên ${s.percent}%`} className="absolute inset-x-0 bottom-0 h-1 bg-slate-300">
              <span className="block h-full bg-primary transition-[width]" style={{ width: `${s.percent}%` }} />
            </span>
          )}
          {onEdit && s.url && s.state === 'idle' && isEditableImage(s.file.type) && (
            <button
              type="button"
              onClick={() => onEdit(s.id)}
              aria-label={`Chỉnh sửa ${s.file.name}`}
              className="absolute bottom-0.5 left-0.5 inline-flex size-7 items-center justify-center rounded-full bg-slate-900/60 text-white active:bg-slate-900/80 md:hover:bg-slate-900/80"
            >
              <Pencil size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRemove(s.id)}
            aria-label={s.state === 'sending' ? `Hủy gửi ${s.file.name}` : `Bỏ ${s.file.name}`}
            className="absolute right-0.5 top-0.5 inline-flex size-7 items-center justify-center rounded-full bg-slate-900/60 text-white active:bg-slate-900/80 md:hover:bg-slate-900/80"
          >
            <X size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}
