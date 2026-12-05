import { useCallback, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getSupplierPriceList, saveSupplierPriceListContent } from '@/actions';
import type { PriceItemKind, SupplierPriceItem, SupplierPriceListDetail } from '@/types';
import queryClient from '@/utils/query';
import { getApiErrorCode, getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_DETAIL_KEY, PRICE_LIST_KEY, PRICE_LIST_STATS_KEY } from '../../_constants/supplier-price-lists.constants';
import { createEmptyItem } from './editor.constants';

const snapshot = (items: SupplierPriceItem[]) => JSON.stringify(items);

// Trạng thái soạn nội dung bảng giá nháp: danh sách mục trong bộ nhớ, dirty, lưu bằng PUT /content
// theo khóa lạc quan `revision` (409 PRICE_LIST_REVISION_CONFLICT → cho tải lại bản mới nhất)
export function usePriceListEditor(
  detail: SupplierPriceListDetail,
  onSaved: (d: SupplierPriceListDetail) => void,
  pendingItem?: SupplierPriceItem,
) {
  // pendingItem: mục mới chưa lưu (từ "Khai báo giá"), nên đã tính là thay đổi chưa lưu
  const [items, setItems] = useState<SupplierPriceItem[]>(pendingItem ? [...detail.items, pendingItem] : detail.items);
  const [baseline, setBaseline] = useState(() => snapshot(detail.items));
  const [revision, setRevision] = useState(detail.revision);
  const [conflict, setConflict] = useState(false);

  const dirty = useMemo(() => snapshot(items) !== baseline, [items, baseline]);

  const adopt = useCallback((d: SupplierPriceListDetail) => {
    setItems(d.items);
    setBaseline(snapshot(d.items));
    setRevision(d.revision);
    setConflict(false);
  }, []);

  const save = useMutation({
    mutationFn: () =>
      saveSupplierPriceListContent(detail.id, { revision, items: items.map((it, i) => ({ ...it, sortOrder: i })) }),
    onSuccess: (d) => {
      adopt(d);
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY, d.id] });
      toast.success('Đã lưu nội dung bảng giá');
      onSaved(d);
    },
    onError: (e) => {
      if (getApiErrorCode(e) === 'PRICE_LIST_REVISION_CONFLICT') setConflict(true);
      toast.error(getPriceListErrorMessage(e, 'Không thể lưu nội dung bảng giá'));
    },
  });

  // Bỏ thay đổi đang soạn, lấy bản mới nhất từ server
  const reload = useMutation({
    mutationFn: () => getSupplierPriceList(detail.id),
    onSuccess: (d) => {
      adopt(d);
      onSaved(d);
      toast.success('Đã tải lại bản mới nhất');
    },
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể tải lại bảng giá')),
  });

  const patchItem = useCallback((index: number, patch: Partial<SupplierPriceItem>) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }, []);

  const removeItem = useCallback((index: number) => setItems((prev) => prev.filter((_, i) => i !== index)), []);

  /** Thêm mục trống ở cuối, trả về chỉ số để mở form soạn */
  const addItem = useCallback(
    (kind: PriceItemKind): number => {
      setItems((prev) => [...prev, createEmptyItem(kind, prev.length)]);
      return items.length;
    },
    [items.length],
  );

  return { items, dirty, conflict, save, reload, patchItem, removeItem, addItem };
}
