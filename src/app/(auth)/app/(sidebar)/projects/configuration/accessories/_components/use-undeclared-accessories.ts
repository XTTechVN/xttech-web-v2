import { useQuery } from '@tanstack/react-query';
import { getAccessories } from '@/actions';

const FETCH_LIMIT = 9999;

/** Phụ kiện của mọi hãng mà cả món lẫn nhóm đều chưa khai cách tính tiền (backend quyết định qua resolvedPricingGroup) */
export function useUndeclaredAccessories() {
  return useQuery({
    // Cùng gốc 'accessories' để tự làm mới sau khi sửa phụ kiện hoặc nhóm
    queryKey: ['accessories', 'undeclared-pricing'],
    queryFn: async () => {
      const { items, meta } = await getAccessories({ limit: FETCH_LIMIT, offset: 0, allowDeleted: false });
      return {
        items: items.filter((a) => !a.resolvedPricingGroup),
        /** Còn phụ kiện chưa tải về nên số đếm có thể thiếu */
        truncated: meta.total > items.length,
      };
    },
  });
}
