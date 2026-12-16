'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, SendHorizontal, X } from 'lucide-react';
import { popLayer, pushLayer } from '@/components-remake/layers';
import { cn } from '@/utils/cn';
import type { MediaAsset } from '@/types';
import { MediaAlbumMenu } from './media-album-menu';
import { MediaGrid } from './media-grid';
import { ALBUM_ALL, ALBUM_VIDEOS, useMediaLibrary } from './use-media-library';

interface Props {
  /** assetId -> số thứ tự đã chọn; việc chọn nằm ở ô soạn (ảnh chọn xong hiện ở dải xem trước phía trên) */
  selected: ReadonlyMap<string, number>;
  loadingIds: Readonly<Record<string, true>>;
  /** Tổng số tệp đang chờ gửi trong ô soạn */
  count: number;
  sending: boolean;
  onToggle: (asset: MediaAsset) => void;
  /** Bấm Gửi N: gửi các tệp đang chờ cùng chữ trong ô soạn */
  onSend: () => void;
  onClose: () => void;
}

const albumTitle = (id: string, albums: ReturnType<typeof useMediaLibrary>['albums']): string => {
  if (id === ALBUM_ALL) return 'Tất cả';
  if (id === ALBUM_VIDEOS) return 'Video';
  return albums?.albums.find((a) => a.id === id)?.name ?? 'Album';
};

/** Bảng chọn ảnh/video nằm ngay dưới ô soạn tin (như Messenger): lưới toàn bộ thư viện máy, chọn nhiều có đánh số, đổi album */
export function MediaPickerPanel({ selected, loadingIds, count, sending, onToggle, onSend, onClose }: Props) {
  const lib = useMediaLibrary();
  const [albumOpen, setAlbumOpen] = useState(false);
  const closeRef = useRef(onClose);
  const { permission, recheckPermission } = lib;
  const denied = permission === 'denied' || permission === 'prompt';

  useEffect(() => {
    closeRef.current = onClose;
  });

  // Nút Back (Android, vuốt iOS) đóng bảng chọn thay vì rời trang chat
  useEffect(() => {
    const layer = pushLayer(() => closeRef.current());
    return () => popLayer(layer);
  }, []);

  // Người dùng cấp quyền trong màn cài đặt rồi quay lại app: kiểm tra lại
  useEffect(() => {
    if (!denied) return;
    const onVisible = () => document.visibilityState === 'visible' && void recheckPermission();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [denied, recheckPermission]);

  const chooseAlbum = (id: string) => {
    lib.chooseAlbum(id);
    setAlbumOpen(false);
  };

  return (
    <section aria-label="Chọn ảnh hoặc video" className="relative -mx-3 mt-2 flex h-[46dvh] min-h-0 flex-col border-t border-slate-200 bg-white">
      <header className="flex flex-none items-center gap-1 px-3">
        <button
          type="button"
          onClick={() => setAlbumOpen((open) => !open)}
          aria-expanded={albumOpen}
          disabled={denied}
          className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-control px-2 font-heading text-base font-semibold text-slate-900 active:bg-slate-100 disabled:opacity-60"
        >
          <span className="truncate">{albumTitle(lib.albumId, lib.albums)}</span>
          <ChevronDown size={18} className={cn('flex-none transition', albumOpen && 'rotate-180')} />
        </button>
        <span className="flex-1" />
        <button type="button" onClick={onClose} aria-label="Đóng bảng chọn ảnh" className="flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-900/10">
          <X size={18} />
        </button>
      </header>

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
          <MediaGrid
            items={lib.items}
            selected={selected}
            loadingIds={loadingIds}
            hasMore={lib.hasMore}
            loading={lib.loading}
            padBottom={count > 0}
            onToggle={onToggle}
            onLoadMore={lib.loadMore}
          />
        </>
      )}

      {count > 0 && !denied && (
        <button
          type="button"
          onClick={onSend}
          disabled={sending}
          className="absolute inset-x-3 bottom-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-white shadow-lg transition active:opacity-80 disabled:opacity-60"
        >
          {sending ? <Loader2 size={20} className="animate-spin" /> : <SendHorizontal size={20} />}
          Gửi {count}
        </button>
      )}
    </section>
  );
}
