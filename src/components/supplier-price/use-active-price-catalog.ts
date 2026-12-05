import { useQuery } from '@tanstack/react-query';
import { getActiveSupplierPriceCatalog } from '@/actions';
import { SUPPLIER_PRICE_ACTIVE_KEY } from '@/config';
import { useCan } from '@/hooks/use-can';

// Xem chi tiết giá vốn NCC / lấy bảng giá đang hiệu lực: supplier_price:read hoặc quyền tạo-sửa vị trí cửa (khớp Backend)
export function useCanViewSupplierPrice(): boolean {
  const { can } = useCan();
  return can('supplier_price:read') || can('project_door_position:create') || can('project_door_position:update');
}

// Bảng giá đang hiệu lực của NCC (cache dùng chung theo NCC). NCC chưa có bảng giá active => Backend 404 => data undefined
export function useActivePriceCatalog(supplierId: number | null | undefined, enabled = true) {
  const canView = useCanViewSupplierPrice();
  return useQuery({
    queryKey: [SUPPLIER_PRICE_ACTIVE_KEY, supplierId],
    queryFn: () => getActiveSupplierPriceCatalog(supplierId as number),
    enabled: enabled && canView && !!supplierId,
    staleTime: 60_000,
    retry: false,
  });
}
