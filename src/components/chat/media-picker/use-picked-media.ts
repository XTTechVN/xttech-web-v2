import { useMemo, useState } from 'react';
import { NativeMedia } from '@/utils/native-media';
import type { PendingFile, Staged } from '../composer-staged';
import type { MediaAsset } from '@/types';

interface Options {
  /** Tệp đang chờ gửi trong ô soạn (nguồn sự thật của việc đã chọn) */
  items: Staged[];
  addPending: (pending: PendingFile) => number | null;
  remove: (id: number) => void;
}

/**
 * Chọn ảnh/video từ thư viện máy: chạm là vào ngay hàng chờ của ô soạn bằng ảnh thu nhỏ có sẵn, tệp thật đọc ở nền;
 * bấm lại ô đã chọn, hoặc bỏ tệp ở dải xem trước, thì bỏ chọn (đang đọc thì kết quả đến sau bị bỏ). Số thứ tự trên lưới = thứ tự trong hàng chờ.
 */
export function usePickedMedia({ items, addPending, remove }: Options) {
  // assetId -> id của tệp trong hàng chờ
  const [picked, setPicked] = useState<Record<string, number>>({});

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

  const toggle = (asset: MediaAsset) => {
    if (selected.has(asset.id)) {
      remove(picked[asset.id]);
      return;
    }
    const id = addPending({ kind: asset.kind, thumb: asset.thumb, read: () => NativeMedia.readFile(asset) });
    if (id !== null) setPicked((m) => ({ ...m, [asset.id]: id }));
  };

  return { selected, toggle };
}
