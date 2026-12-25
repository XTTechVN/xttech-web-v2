'use client';

import { useQuery } from '@tanstack/react-query';
import { getAdjustmentWorkspace, previewPurchaseAdjustment } from '@/actions/finance';
import useDebounce from '@/hooks/use-debounce';
import type { PurchaseAdjustmentInput } from '@/types';

export const ADJUSTMENT_WORKSPACE_KEY = 'purchase-adjustment-workspace';
export const ADJUSTMENT_PREVIEW_KEY = 'purchase-adjustment-preview';

export function useAdjustmentWorkspace(invoiceId: number) {
  return useQuery({
    queryKey: [ADJUSTMENT_WORKSPACE_KEY, invoiceId],
    queryFn: () => getAdjustmentWorkspace(invoiceId),
    // Chỉ tải lại khi người dùng thao tác, để không mất phần đang sửa
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Xem trước trễ 400 ms. `input` phải được memo ở nơi gọi */
export function useAdjustmentPreview(input: PurchaseAdjustmentInput, enabled: boolean) {
  const debounced = useDebounce(input, 400);
  const query = useQuery({
    queryKey: [ADJUSTMENT_PREVIEW_KEY, debounced],
    queryFn: ({ signal }) => previewPurchaseAdjustment(debounced, signal),
    enabled,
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
