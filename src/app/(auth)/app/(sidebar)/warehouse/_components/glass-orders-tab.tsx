'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { GLASS_ORDERS_QUERY_KEY, GlassOrderGenerateModal, GlassOrdersList } from '@/components/warehouse';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
import type { WarehouseSupplier } from '@/types';

interface Props {
  suppliers: WarehouseSupplier[];
}

// Đơn đặt kính toàn doanh nghiệp; thu hẹp bằng tìm kiếm và bộ lọc. Danh sách và hộp thoại dùng chung với trang dự án.
export function GlassOrdersTab({ suppliers }: Props) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const glassSuppliers = suppliers.filter((s) => s.supplierType === 'glass');

  return (
    <>
      <GlassOrdersList
        glassSuppliers={glassSuppliers}
        actions={
          can('glass_order:create') && (
            <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setGenerating(true)}>
              Lập đơn đặt kính
            </Button>
          )
        }
      />
      <GlassOrderGenerateModal
        isOpen={generating}
        onClose={() => setGenerating(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: [GLASS_ORDERS_QUERY_KEY] })}
      />
    </>
  );
}
