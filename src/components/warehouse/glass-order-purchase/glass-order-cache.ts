import { useQuery, type QueryClient } from '@tanstack/react-query';
import { getProjectGlassOrderDetail } from '@/actions';

export const GLASS_ORDERS_QUERY_KEY = 'glass-orders';

export function useGlassOrderDetail(projectId: number, orderId: number) {
  return useQuery({
    queryKey: [GLASS_ORDERS_QUERY_KEY, 'detail', projectId, orderId],
    queryFn: () => getProjectGlassOrderDetail(projectId, orderId),
    staleTime: 0,
  });
}

/** Làm mới danh sách, chi tiết, công nợ NCC và số liệu tài chính sau khi đổi NCC hoặc tiền */
export function invalidateGlassOrders(queryClient: QueryClient) {
  [GLASS_ORDERS_QUERY_KEY, 'warehouse', 'finance'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
}
