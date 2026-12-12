'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';
import { showErrorToast } from '@/utils/error';
import { closeHistoryLayers } from '@/utils/history-layer';

const PARAM = 'id';

interface Options<T> {
  /** Tiền tố query key; đặt cùng gốc với miền dữ liệu để invalidate của miền làm mới cả bản ghi này */
  queryKey: readonly string[];
  /** API chi tiết theo id */
  fetcher: (id: number) => Promise<T>;
  /** Cho hộp thoại tự tải theo id: nhận bản ghi một lần rồi hook nhả liên kết (`record` luôn null) */
  onLoaded?: (record: T) => void;
}

/**
 * Mở đúng bản ghi từ `?id=` (chuông, thông báo đẩy), kể cả khi đang đứng sẵn ở trang đó.
 * `?id=` được bỏ khỏi URL ngay khi nhận: đóng hộp thoại là URL đã sạch, Back không mở lại,
 * và bấm lại đúng thông báo đó vẫn mở được.
 * Component gọi hook phải nằm trong `<Suspense>` (useSearchParams).
 */
export function useLinkedRecord<T>({ queryKey, fetcher, onLoaded }: Options<T>) {
  const raw = useSearchParams().get(PARAM);
  const queryClient = useQueryClient();
  const [seen, setSeen] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);

  // Cập nhật ngay khi render (không qua effect) mỗi khi ?id= đổi
  if (raw !== seen) {
    setSeen(raw);
    const id = Number(raw);
    if (Number.isInteger(id) && id > 0) setTargetId(id);
  }

  useEffect(() => {
    if (raw === null) return;
    // Trễ một nhịp: lúc mới tải trang, Next chưa kịp theo dõi history nên searchParams sẽ không cập nhật
    const timer = setTimeout(() => closeHistoryLayers(PARAM), 0);
    return () => clearTimeout(timer);
  }, [raw]);

  const key = [...queryKey, targetId];
  const query = useQuery({
    queryKey: key,
    enabled: targetId !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      try {
        const record = await fetcher(targetId as number);
        if (onLoaded) {
          onLoaded(record);
          setTargetId(null);
        }
        return record;
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        const gone = status === 403 || status === 404;
        // Đã mở rồi mới lỗi (vd vừa xóa bản ghi): đóng êm; lỗi mạng khi làm mới thì giữ dữ liệu đang có
        if (queryClient.getQueryData(key) !== undefined) {
          if (gone) setTargetId(null);
        } else {
          if (gone) toast.error('Bản ghi không còn hoặc bạn không có quyền xem.', { id: 'linked-record' });
          else showErrorToast(error, 'Không mở được bản ghi');
          setTargetId(null);
        }
        throw error;
      }
    },
  });

  const close = useCallback(() => setTargetId(null), []);
  const record: T | null = targetId !== null && !onLoaded ? (query.data ?? null) : null;

  return { record, close };
}
