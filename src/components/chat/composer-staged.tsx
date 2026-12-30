'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, Pencil, Play, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { CHAT_FILE_MAX_BYTES, isImageMime, isVideoMime } from '@/utils/chat-file';
import { isEditableImage } from '@/utils/chat-image';
import { compressImage } from '@/utils/image-compress';

export const MAX_STAGED = 10;

export type StagedKind = 'image' | 'video' | 'file';

export type Staged = {
  id: number;
  kind: StagedKind;
  name: string;
  /** null khi còn đang đọc từ thư viện máy, hoặc đọc hỏng */
  file: File | null;
  /** Tệp sẽ gửi (đã đọc và nén xong); ném lỗi khi không đọc được. Gửi được ngay cả khi chưa xong */
  ready: Promise<File>;
  /** Ảnh xem trước: object URL của tệp, hoặc ảnh thu nhỏ của thư viện máy */
  url: string | null;
  /** Nén ảnh trước khi gửi (nút Ảnh); nút Tệp giữ nguyên bản gốc */
  compress: boolean;
  percent: number;
  state: 'preparing' | 'idle' | 'sending' | 'error';
};

/** Tệp từ thư viện máy: hiện ngay bằng ảnh thu nhỏ, đọc tệp thật ở nền */
export interface PendingFile {
  kind: 'image' | 'video';
  thumb: string;
  /** `resized`: app đã thu nhỏ sẵn, không nén lần nữa */
  read: () => Promise<{ file: File; resized: boolean }>;
}

const kindOf = (mime: string): StagedKind => (isImageMime(mime) ? 'image' : isVideoMime(mime) ? 'video' : 'file');
const release = (url: string | null | undefined) => url?.startsWith('blob:') && URL.revokeObjectURL(url);

// Nén lần lượt từng ảnh: nhiều ảnh 12MP giải mã cùng lúc dễ làm điện thoại hết bộ nhớ
let compressing: Promise<unknown> = Promise.resolve();
const compressInTurn = (file: File): Promise<File> => {
  const result = compressing.then(() => compressImage(file));
  compressing = result;
  return result;
};

/** Tệp đã chọn nhưng chưa gửi: ảnh có đường dẫn xem trước (object URL), thu hồi khi bỏ hoặc đóng khung */
export function useStagedFiles(maxBytes: number = CHAT_FILE_MAX_BYTES) {
  const [items, setItems] = useState<Staged[]>([]);
  const [error, setError] = useState('');
  const nextId = useRef(1);
  // Bản mới nhất, cập nhật ngay trong cùng lượt để nhiều lần chọn liên tiếp không ghi đè nhau
  const itemsRef = useRef(items);

  const commit = (next: Staged[]) => {
    itemsRef.current = next;
    setItems(next);
  };
  const patch = (id: number, data: Partial<Staged>) => commit(itemsRef.current.map((s) => (s.id === id ? { ...s, ...data } : s)));

  useEffect(
    () => () => {
      itemsRef.current.forEach((s) => release(s.url));
      itemsRef.current = [];
    },
    [],
  );

  const sizeError = `Tệp quá lớn (tối đa ${Math.ceil(maxBytes / 1024 / 1024)}MB).`;

  // Kết quả đến sau khi ô đã bị bỏ hoặc đã thay bằng tệp khác thì bỏ qua
  const track = (id: number, ready: Promise<File>) => {
    const current = () => itemsRef.current.find((s) => s.id === id && s.ready === ready);
    ready.then(
      (file) => {
        const item = current();
        if (!item) return;
        const url = item.url?.startsWith('blob:') || kindOf(file.type) === 'file' ? item.url : URL.createObjectURL(file);
        patch(id, { file, name: file.name, url, state: item.state === 'preparing' ? 'idle' : item.state });
      },
      (e: unknown) => {
        if (!current()) return;
        patch(id, { state: 'error' });
        setError(e instanceof Error ? e.message : 'Không đọc được tệp đã chọn.');
      },
    );
  };

  /** Thêm tệp vào hàng chờ (bỏ tệp quá lớn / quá số lượng) */
  const add = (files: File[], { compress }: { compress: boolean }) => {
    const room = MAX_STAGED - itemsRef.current.length;
    const accepted = files.filter((f) => f.size <= maxBytes);
    const messages: string[] = [];
    if (accepted.length < files.length) messages.push(`Có tệp quá lớn (tối đa ${Math.ceil(maxBytes / 1024 / 1024)}MB) nên đã bỏ qua.`);
    if (accepted.length > room) messages.push(`Mỗi lần gửi tối đa ${MAX_STAGED} tệp.`);
    setError(messages.join(' '));
    const added = accepted.slice(0, Math.max(room, 0)).map<Staged>((file) => {
      const kind = kindOf(file.type);
      const work = compress && kind === 'image';
      return {
        id: nextId.current++,
        kind,
        name: file.name,
        file,
        ready: work ? compressInTurn(file) : Promise.resolve(file),
        url: kind === 'file' ? null : URL.createObjectURL(file),
        compress,
        percent: 0,
        state: work ? 'preparing' : 'idle',
      };
    });
    if (!added.length) return;
    commit([...itemsRef.current, ...added]);
    added.forEach((s) => s.state === 'preparing' && track(s.id, s.ready));
  };

  /** Thêm một tệp của thư viện máy: ô hiện ngay, tệp đọc ở nền. Trả id của ô, null nếu đã đủ số lượng */
  const addPending = ({ kind, thumb, read }: PendingFile): number | null => {
    if (itemsRef.current.length >= MAX_STAGED) {
      setError(`Mỗi lần gửi tối đa ${MAX_STAGED} tệp.`);
      return null;
    }
    const id = nextId.current++;
    const ready = read().then(({ file, resized }) => {
      if (file.size > maxBytes) throw new Error(sizeError);
      return resized ? file : compressInTurn(file);
    });
    setError('');
    commit([...itemsRef.current, { id, kind, name: kind === 'video' ? 'Video' : 'Ảnh', file: null, ready, url: thumb || null, compress: true, percent: 0, state: 'preparing' }]);
    track(id, ready);
    return id;
  };

  const remove = (id: number) => {
    release(itemsRef.current.find((s) => s.id === id)?.url);
    commit(itemsRef.current.filter((s) => s.id !== id));
  };

  /** Lấy các ô ra khỏi hàng chờ mà không thu hồi ảnh xem trước: nơi nhận (hàng gửi) giữ và thu hồi sau */
  const take = (ids: number[]) => commit(itemsRef.current.filter((s) => !ids.includes(s.id)));

  /** Thay tệp bằng bản đã chỉnh sửa (ảnh), cập nhật ảnh xem trước */
  const replace = (id: number, file: File) => {
    const old = itemsRef.current.find((s) => s.id === id);
    if (!old) return;
    release(old.url);
    const ready = old.compress ? compressInTurn(file) : Promise.resolve(file);
    patch(id, { file, name: file.name, url: URL.createObjectURL(file), ready, state: 'preparing' });
    track(id, ready);
  };

  return { items, error, clearError: () => setError(''), add, addPending, remove, take, replace, patch };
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
  // Đang đọc hoặc nén thì chưa sửa được: bản nén xong sẽ thay tệp ngay dưới trình sửa ảnh
  const canEdit = (s: Staged) => !!onEdit && !!s.url && !!s.file && s.state === 'idle' && isEditableImage(s.file.type);
  return (
    <ul aria-label="Tệp chờ gửi" className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-1 [scrollbar-width:thin]">
      {items.map((s) => (
        <li
          key={s.id}
          className={cn(
            'relative flex-none overflow-hidden rounded-block bg-slate-100',
            s.kind !== 'file' ? 'size-14 md:size-16' : 'flex h-11 w-48 items-center gap-2 pl-2.5 pr-8',
            s.state === 'error' && 'ring-2 ring-red-500',
          )}
        >
          {s.kind !== 'file' ? (
            s.kind === 'video' && s.file && s.url ? (
              <>
                <video src={s.url} muted preload="metadata" aria-label={s.name} className="size-full object-cover" />
                <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
                  <Play size={18} className="fill-white text-white" />
                </span>
              </>
            ) : (
              canEdit(s) ? (
                <button type="button" onClick={() => onEdit?.(s.id)} aria-label={`Chỉnh sửa ${s.name}`} className="block size-full">
                  <img src={s.url ?? undefined} alt={s.name} className="size-full object-cover" />
                </button>
              ) : (
                s.url && <img src={s.url} alt={s.name} className="size-full object-cover" />
              )
            )
          ) : (
            <>
              <FileText size={18} strokeWidth={1.5} aria-hidden className="flex-none text-primary" />
              <span className="min-w-0 truncate text-sm text-slate-900">{s.name}</span>
            </>
          )}
          {s.state === 'preparing' && (
            <span role="status" aria-label={`Đang chuẩn bị ${s.name}`} className="absolute bottom-1 right-1 rounded-full bg-slate-900/60 p-1 text-white">
              <Loader2 size={12} className="animate-spin" />
            </span>
          )}
          {s.state === 'sending' && (
            <span role="status" aria-label={`Đang tải lên ${s.percent}%`} className="absolute inset-x-0 bottom-0 h-1 bg-slate-300">
              <span className="block h-full bg-primary transition-[width]" style={{ width: `${s.percent}%` }} />
            </span>
          )}
          {canEdit(s) && (
            <button
              type="button"
              onClick={() => onEdit?.(s.id)}
              aria-label={`Chỉnh sửa ${s.name}`}
              className="absolute bottom-0.5 left-0.5 inline-flex size-6 items-center justify-center rounded-full bg-slate-900/60 text-white active:bg-slate-900/80 md:hover:bg-slate-900/80"
            >
              <Pencil size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRemove(s.id)}
            aria-label={s.state === 'sending' ? `Hủy gửi ${s.name}` : `Bỏ ${s.name}`}
            className={cn(
              'absolute inline-flex size-6 items-center justify-center rounded-full',
              // Thẻ tệp thấp nên nút nằm giữa bên phải, nền nhạt; ảnh thì nút ở góc trên
              s.kind === 'file'
                ? 'right-1 top-1/2 -translate-y-1/2 text-slate-500 active:bg-slate-200 md:hover:bg-slate-200'
                : 'right-0.5 top-0.5 bg-slate-900/60 text-white active:bg-slate-900/80 md:hover:bg-slate-900/80',
            )}
          >
            <X size={13} />
          </button>
        </li>
      ))}
    </ul>
  );
}
