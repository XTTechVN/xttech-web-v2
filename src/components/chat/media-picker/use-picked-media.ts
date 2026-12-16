import { useMemo, useRef, useState } from 'react';
import { NativeMedia } from '@/utils/native-media';
import { MAX_STAGED, type Staged } from '../composer-staged';
import type { MediaAsset } from '@/types';

const without = <T>(record: Record<string, T>, key: string): Record<string, T> => {
  const next = { ...record };
  delete next[key];
  return next;
};

interface Options {
  /** Tệp đang chờ gửi trong ô soạn (nguồn sự thật của việc đã chọn) */
  items: Staged[];
  add: (files: File[]) => Staged[];
  remove: (id: number) => void;
  onError: (message: string) => void;
}

/**
 * Chọn ảnh/video từ thư viện máy: chọn xong tệp được đọc rồi vào ngay hàng chờ của ô soạn (hiện xem trước, bấm để sửa ảnh);
 * bấm lại ô đã chọn, hoặc bỏ tệp ở dải xem trước, thì bỏ chọn. Số thứ tự trên lưới = thứ tự trong hàng chờ.
 */
export function usePickedMedia({ items, add, remove, onError }: Options) {
  // assetId -> id của tệp trong hàng chờ
  const [picked, setPicked] = useState<Record<string, number>>({});
  // assetId đang được đọc từ máy (ô hiện vòng quay)
  const [loading, setLoading] = useState<Record<string, true>>({});
  // Mã của lần đọc đang hợp lệ theo assetId: bấm lại khi đang đọc thì hủy (mã bị xóa), kết quả đến sau bị bỏ
  const tokens = useRef<Record<string, number>>({});
  const seq = useRef(0);

  const selected = useMemo(() => {
    const assetOf = new Map(Object.entries(picked).map(([assetId, stagedId]) => [stagedId, assetId]));
    const order = new Map<string, number>();
    let n = 0;
    for (const item of items) {
      const assetId = assetOf.get(item.id);
      if (assetId) order.set(assetId, ++n);
    }
    return order;
  }, [picked, items]);

  const clearLoading = (assetId: string) => setLoading((m) => without(m, assetId));

  const toggle = (asset: MediaAsset) => {
    const stagedId = picked[asset.id];
    if (stagedId !== undefined && items.some((i) => i.id === stagedId)) {
      remove(stagedId);
      setPicked((m) => without(m, asset.id));
      return;
    }
    if (tokens.current[asset.id] !== undefined) {
      delete tokens.current[asset.id];
      clearLoading(asset.id);
      return;
    }
    if (items.length + Object.keys(loading).length >= MAX_STAGED) {
      onError(`Mỗi lần gửi tối đa ${MAX_STAGED} tệp.`);
      return;
    }
    const token = ++seq.current;
    tokens.current[asset.id] = token;
    setLoading((m) => ({ ...m, [asset.id]: true }));
    NativeMedia.readFile(asset)
      .then((file) => {
        if (tokens.current[asset.id] !== token) return;
        const [item] = add([file]);
        if (item) setPicked((m) => ({ ...m, [asset.id]: item.id }));
      })
      .catch((e: unknown) => {
        if (tokens.current[asset.id] === token) onError(e instanceof Error ? e.message : 'Không đọc được ảnh hoặc video đã chọn.');
      })
      .finally(() => {
        if (tokens.current[asset.id] !== token) return;
        delete tokens.current[asset.id];
        clearLoading(asset.id);
      });
  };

  return { selected, loading, toggle };
}
