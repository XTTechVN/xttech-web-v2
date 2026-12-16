import { useCallback, useEffect, useRef, useState } from 'react';
import { NativeMedia } from '@/utils/native-media';
import type { MediaAlbums, MediaAsset, MediaPermission } from '@/types';

const PAGE = 60;
export const ALBUM_ALL = 'all';
export const ALBUM_VIDEOS = 'videos';

/** Thư viện ảnh/video của máy: quyền, album, danh sách phân trang và các mục đã chọn (theo thứ tự chọn) */
export function useMediaLibrary(max: number) {
  const [permission, setPermission] = useState<MediaPermission | null>(null);
  const [albums, setAlbums] = useState<MediaAlbums | null>(null);
  const [albumId, setAlbumId] = useState(ALBUM_ALL);
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<MediaAsset[]>([]);
  // Mỗi lần đổi album / xin lại quyền tăng số này để bỏ kết quả của lần tải cũ
  const generation = useRef(0);
  const offset = useRef(0);
  const busy = useRef(false);

  // Bỏ kết quả của mọi lần tải đang chạy (đổi album, đóng bảng chọn)
  const invalidate = useCallback(() => {
    generation.current += 1;
  }, []);

  const loadPage = useCallback(async (album: string, reset: boolean) => {
    if (busy.current && !reset) return;
    const mine = reset ? ++generation.current : generation.current;
    busy.current = true;
    if (reset) {
      offset.current = 0;
      setLoading(true);
    }
    try {
      const page = await NativeMedia.getAssets(album, offset.current, PAGE);
      if (mine !== generation.current) return;
      offset.current += page.items.length;
      setItems((list) => (reset ? page.items : [...list, ...page.items]));
      setHasMore(page.hasMore);
      setFailed(false);
    } catch {
      if (mine === generation.current) setFailed(true);
    } finally {
      if (mine === generation.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  }, []);

  const loadLibrary = useCallback(
    async (album: string) => {
      try {
        setAlbums(await NativeMedia.getAlbums());
      } catch {
        // Danh sách album lỗi thì vẫn xem được "Tất cả"
      }
      await loadPage(album, true);
    },
    [loadPage],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let status = await NativeMedia.getPermission();
      if (status !== 'granted' && status !== 'limited') status = await NativeMedia.requestPermission();
      if (cancelled) return;
      setPermission(status);
      if (status === 'granted' || status === 'limited') await loadLibrary(ALBUM_ALL);
      else setLoading(false);
    })();
    return () => {
      cancelled = true;
      invalidate();
    };
  }, [loadLibrary, invalidate]);

  const chooseAlbum = (id: string) => {
    if (id === albumId) return;
    setAlbumId(id);
    setItems([]);
    void loadPage(id, true);
  };

  const loadMore = () => {
    if (hasMore && !busy.current) void loadPage(albumId, false);
  };

  const toggle = (asset: MediaAsset) =>
    setSelected((list) => {
      if (list.some((a) => a.id === asset.id)) return list.filter((a) => a.id !== asset.id);
      return list.length >= max ? list : [...list, asset];
    });

  /** Xin lại quyền (lần đầu bị từ chối) rồi tải thư viện */
  const retryPermission = async () => {
    const status = await NativeMedia.requestPermission();
    setPermission(status);
    if (status === 'granted' || status === 'limited') await loadLibrary(albumId);
    else await NativeMedia.openSettings();
  };

  /** Quyền "một số ảnh": chọn thêm ảnh cho app rồi tải lại */
  const addMoreAccess = async () => {
    const status = await NativeMedia.openLimitedPicker();
    setPermission(status);
    await loadLibrary(albumId);
  };

  /** Quay lại app từ màn cài đặt: kiểm tra lại quyền */
  const recheckPermission = async () => {
    const status = await NativeMedia.getPermission();
    setPermission(status);
    if (status === 'granted' || status === 'limited') await loadLibrary(albumId);
  };

  return { permission, albums, albumId, items, hasMore, loading, failed, selected, chooseAlbum, loadMore, toggle, retryPermission, addMoreAccess, recheckPermission };
}
