'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, Loader2, SendHorizontal } from 'lucide-react';
import { Drawer, DrawerFooter, DrawerHeader } from '@/components-remake';
import { cn } from '@/utils/cn';
import { NativeMedia } from '@/utils/native-media';
import { MediaAlbumMenu } from './media-album-menu';
import { MediaGrid } from './media-grid';
import { ALBUM_ALL, ALBUM_VIDEOS, useMediaLibrary } from './use-media-library';

const MAX_CAPTION = 2000;

interface Props {
  /** Số tệp còn chọn được (tối đa mỗi lần gửi trừ số tệp đã chờ trong ô soạn) */
  max: number;
  onClose: () => void;
  /** Bấm Gửi: nhận các tệp đã đọc xong theo thứ tự chọn và chú thích (có thể rỗng). Ném lỗi thì sheet giữ nguyên và hiện lỗi */
  onSend: (files: File[], caption: string) => Promise<void>;
}

const albumTitle = (id: string, albums: ReturnType<typeof useMediaLibrary>['albums']): string => {
  if (id === ALBUM_ALL) return 'Tất cả';
  if (id === ALBUM_VIDEOS) return 'Video';
  return albums?.albums.find((a) => a.id === id)?.name ?? 'Album';
};

/** Bảng chọn ảnh/video của app: lưới toàn bộ thư viện máy, chọn nhiều có đánh số, đổi album, chú thích và Gửi */
export function MediaPickerSheet({ max, onClose, onSend }: Props) {
  const lib = useMediaLibrary(max);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { permission, recheckPermission } = lib;
  const denied = permission === 'denied' || permission === 'prompt';

  // Người dùng cấp quyền trong màn cài đặt rồi quay lại app: kiểm tra lại
  useEffect(() => {
    if (!denied) return;
    const onVisible = () => document.visibilityState === 'visible' && void recheckPermission();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [denied, recheckPermission]);

  const send = async () => {
    if (sending || lib.selected.length === 0) return;
    setSending(true);
    setError('');
    try {
      const files: File[] = [];
      for (const asset of lib.selected) files.push(await NativeMedia.readFile(asset));
      await onSend(files, caption.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không gửi được ảnh hoặc video đã chọn.');
      setSending(false);
    }
  };

  // Đang đọc tệp thì không đóng: tệp đọc xong vẫn phải đưa vào tin nhắn
  const close = () => {
    if (!sending) onClose();
  };

  const chooseAlbum = (id: string) => {
    lib.chooseAlbum(id);
    setAlbumOpen(false);
  };

  const title = (
    <button
      type="button"
      onClick={() => setAlbumOpen((open) => !open)}
      aria-expanded={albumOpen}
      disabled={denied}
      className="-ml-2 inline-flex min-h-11 max-w-full items-center gap-1 rounded-control px-2 active:bg-slate-100 disabled:opacity-60 md:min-h-9"
    >
      <span className="truncate">{albumTitle(lib.albumId, lib.albums)}</span>
      <ChevronDown size={18} className={cn('flex-none transition', albumOpen && 'rotate-180')} />
    </button>
  );

  return (
    <Drawer isOpen onClose={close} label="Chọn ảnh hoặc video">
      <DrawerHeader compact title={title} onClose={close} />

      {denied ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm text-slate-600">Cần quyền truy cập ảnh và video để chọn từ thư viện của máy.</p>
          <button type="button" onClick={() => void lib.retryPermission()} className="min-h-11 rounded-control bg-primary px-4 text-sm font-medium text-white active:opacity-80">
            Cấp quyền
          </button>
        </div>
      ) : albumOpen ? (
        <MediaAlbumMenu albums={lib.albums} value={lib.albumId} onChoose={chooseAlbum} />
      ) : (
        <>
          {permission === 'limited' && (
            <div className="flex flex-none items-center gap-2 border-b border-slate-100 bg-amber-50 px-4 py-2 text-sm text-slate-700">
              <span className="min-w-0 flex-1">Chỉ thấy các ảnh đã cho phép.</span>
              <button type="button" onClick={() => void lib.addMoreAccess()} className="min-h-9 flex-none rounded-control px-2 font-medium text-primary active:bg-primary/10">
                Chọn thêm ảnh
              </button>
            </div>
          )}
          {lib.failed && <p className="flex-none px-4 py-2 text-sm text-red-600">Không tải được thư viện ảnh. Đóng và mở lại để thử lại.</p>}
          <MediaGrid items={lib.items} selected={lib.selected} hasMore={lib.hasMore} loading={lib.loading} onToggle={lib.toggle} onLoadMore={lib.loadMore} />
        </>
      )}

      <DrawerFooter>
        {error && (
          <p role="alert" className="pb-2 text-sm text-red-600">
            {error}
          </p>
        )}
        {lib.selected.length >= max && <p className="pb-2 text-xs text-slate-500">Mỗi lần gửi tối đa {max} tệp.</p>}
        <div className="flex items-end gap-2">
          <input
            value={caption}
            maxLength={MAX_CAPTION}
            onChange={(e) => setCaption(e.target.value)}
            disabled={sending}
            aria-label="Chú thích"
            placeholder="Thêm chú thích hoặc gửi"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-100 px-4 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-primary/30 disabled:opacity-60 md:min-h-10 md:text-sm"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={sending || lib.selected.length === 0}
            className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white transition active:opacity-80 disabled:bg-slate-300 md:min-h-10"
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
            {sending ? 'Đang chuẩn bị…' : lib.selected.length > 0 ? `Gửi ${lib.selected.length}` : 'Gửi'}
          </button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
