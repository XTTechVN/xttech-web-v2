import { useQuery } from '@tanstack/react-query';
import { getAccessoryDeleteImpact } from '@/actions';
import { useCan } from '@/hooks';
import queryClient from '@/utils/query';

const KEY = 'accessory-delete-impact';

/** Gọi khi server từ chối xóa để hộp xác nhận đang mở hỏi lại combo đang vướng */
export const refreshDeleteImpact = () => queryClient.invalidateQueries({ queryKey: [KEY] });

/** Hỏi server phụ kiện nào còn nằm trong combo; `ids` rỗng = không hỏi */
export function useDeleteImpact(ids: number[]) {
  const { can } = useCan();
  const sorted = [...ids].sort((a, b) => a - b);
  const query = useQuery({
    queryKey: [KEY, sorted],
    queryFn: () => getAccessoryDeleteImpact({ ids: sorted }),
    enabled: sorted.length > 0 && can('catalog:delete'),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return {
    blocked: query.data?.items ?? [],
    checking: query.isFetching,
    failed: query.isError && !query.isFetching,
    retry: () => void query.refetch(),
  };
}
