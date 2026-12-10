import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSupplierDoors } from '@/actions';
import { useCan } from '@/hooks/use-can';

/**
 * Mọi mẫu cửa của NCC cho trình soạn bảng giá (phạm vi áp dụng, Tính thử). Không lọc `isActive`: mẫu tạm ngưng
 * đã liên kết vẫn phải hiện đúng tên để bỏ chọn được. Thiếu `catalog:read` thì không gọi.
 */
export function useSupplierDoorOptions(supplierId: number) {
  const { can } = useCan();
  const canReadDoors = can('catalog:read');
  const query = useQuery({
    queryKey: ['supplier-doors-for-price-scope', supplierId],
    queryFn: () => getSupplierDoors({ supplierId, limit: 9999 }),
    enabled: canReadDoors && !!supplierId,
    staleTime: 60_000,
  });
  const doors = useMemo(() => query.data?.items ?? [], [query.data]);
  return { query, doors, canReadDoors };
}
