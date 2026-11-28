'use client';

import { useQuery } from '@tanstack/react-query';
import { getAccessoryCombos } from '@/actions';
import { BulkDeleteConfirm, type CatalogBulkDelete } from '@/components/catalog';

interface Props {
  bulk: CatalogBulkDelete;
  brandName?: string;
}

// Xóa hàng loạt phụ kiện kéo theo xóa các combo chứa chúng: nêu số combo bị ảnh hưởng
export function AccessoryBulkConfirm({ bulk, brandName }: Props) {
  const combos = useQuery({
    queryKey: ['accessory-combos', 'delete-impact-check'],
    queryFn: async () => (await getAccessoryCombos({ limit: 9999, offset: 0 })).items || [],
    enabled: bulk.isConfirmOpen,
  });
  const ids = new Set(bulk.selectedIds);
  const affected = (combos.data ?? []).filter((c) => (c.comboItems || []).some((i) => ids.has(Number(i.accessoryId))));

  return (
    <BulkDeleteConfirm
      bulk={bulk}
      brandName={brandName}
      extra={
        combos.isLoading
          ? 'Đang kiểm tra combo bị ảnh hưởng...'
          : affected.length > 0
            ? `${affected.length} combo bị xóa theo: ${affected.map((c) => c.name).join(', ')}.`
            : 'Các combo chứa phụ kiện đã chọn (nếu có) cũng bị xóa theo.'
      }
    />
  );
}
