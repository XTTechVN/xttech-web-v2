'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getFreightReceipts, getFreightWorkspace, previewPurchaseFreight } from '@/actions/finance';
import useDebounce from '@/hooks/use-debounce';
import type { FreightReceiptQueryParams, PurchaseFreightInput } from '@/types';

export const FREIGHT_WORKSPACE_KEY = 'purchase-freight-workspace';
export const FREIGHT_PREVIEW_KEY = 'purchase-freight-preview';
export const FREIGHT_RECEIPTS_KEY = 'purchase-freight-receipts';
const PAGE_SIZE = 20;

export function useFreightWorkspace(invoiceId: number) {
  return useQuery({
    queryKey: [FREIGHT_WORKSPACE_KEY, invoiceId],
    queryFn: () => getFreightWorkspace(invoiceId),
    // Chỉ tải lại khi người dùng thao tác, để không mất phần đang sửa
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useFreightReceipts(filter: Pick<FreightReceiptQueryParams, 'search' | 'fromDate' | 'toDate'>) {
  const debounced = useDebounce(filter.search ?? '', 400);
  const params = {
    search: debounced.trim() || undefined,
    fromDate: filter.fromDate || undefined,
    toDate: filter.toDate || undefined,
  };
  return useInfiniteQuery({
    queryKey: [FREIGHT_RECEIPTS_KEY, params],
    queryFn: ({ pageParam }) => getFreightReceipts({ ...params, offset: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.items.length < PAGE_SIZE ? undefined : pages.reduce((sum, p) => sum + p.items.length, 0)),
    gcTime: 0,
  });
}

/** Xem trước trễ 400 ms. `input` phải được memo ở nơi gọi */
export function useFreightPreview(input: PurchaseFreightInput, enabled: boolean) {
  const debounced = useDebounce(input, 400);
  const query = useQuery({
    queryKey: [FREIGHT_PREVIEW_KEY, debounced],
    queryFn: ({ signal }) => previewPurchaseFreight(debounced, signal),
    enabled: enabled && debounced.lines.length > 0,
    placeholderData: (previous) => previous,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return {
    preview: enabled ? query.data : undefined,
    /** true khi số đang hiện chưa khớp với phần đang nhập: không được ghi sổ */
    stale: debounced !== input || query.isFetching || query.isPlaceholderData,
    error: enabled ? query.error : null,
    refetch: query.refetch,
  };
}
