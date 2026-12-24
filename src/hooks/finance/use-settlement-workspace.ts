'use client';

import { useQuery } from '@tanstack/react-query';
import { getSettlementWorkspace, previewPurchaseSettlement } from '@/actions/finance';
import useDebounce from '@/hooks/use-debounce';
import type { SettlementInput } from '@/types';

/** Khóa nằm ngoài prefix `['finance']` để làm mới sổ sách không xóa phần đang sửa dở */
export const SETTLEMENT_WORKSPACE_KEY = 'purchase-settlement-workspace';
export const SETTLEMENT_PREVIEW_KEY = 'purchase-settlement-preview';

export function useSettlementWorkspace(invoiceId: number) {
  return useQuery({
    queryKey: [SETTLEMENT_WORKSPACE_KEY, invoiceId],
    queryFn: () => getSettlementWorkspace(invoiceId),
    // Chỉ tải lại khi người dùng thao tác, để không mất phần đang sửa
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Xem trước trễ 400 ms; đổi dữ liệu thì hủy yêu cầu cũ. `input` phải được memo ở nơi gọi */
export function useSettlementPreview(input: SettlementInput) {
  const debounced = useDebounce(input, 400);
  const query = useQuery({
    queryKey: [SETTLEMENT_PREVIEW_KEY, debounced],
    queryFn: ({ signal }) => previewPurchaseSettlement(debounced, signal),
    // Giữ số cũ trên màn hình trong lúc tính lại (cùng một hóa đơn)
    placeholderData: (previous) => previous,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return {
    preview: query.data,
    /** true khi số đang hiện chưa khớp với lựa chọn hiện tại: không được ghi sổ */
    stale: debounced !== input || query.isFetching || query.isPlaceholderData,
    error: query.error,
    refetch: query.refetch,
  };
}
