'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button, TabState } from '@/components-remake';
import { useCan } from '@/hooks';
import { GlassPanesDetailTable } from '../glass-panes-detail-table';
import { useGlassOrderDetail } from './glass-order-cache';
import { GlassOrderPurchaseSummary } from './purchase-summary';
import { GlassPurchaseInfoDrawer } from './purchase-info-drawer';

/** Phần mở rộng của một dòng đơn kính: thông tin mua và danh sách tấm */
export function GlassOrderDetail({ projectId, orderId }: { projectId: number; orderId: number }) {
  const { can } = useCan();
  const detail = useGlassOrderDetail(projectId, orderId);
  const [editing, setEditing] = useState(false);
  const order = detail.data;

  return (
    <TabState loading={detail.isLoading} error={detail.isError} onRetry={() => detail.refetch()} empty={!order} emptyText="Không có dữ liệu đơn kính.">
      {order && (
        <div className="flex flex-col gap-3">
          {/* Giữ trong khung nhìn khi bảng cuộn ngang trên điện thoại */}
          <div className="sticky left-4 flex w-fit max-w-[calc(100vw-4rem)] flex-wrap items-center gap-x-4 gap-y-2">
            <GlassOrderPurchaseSummary supplierName={order.supplierName} totalAmount={order.totalAmount} inline />
            {order.canEditPurchaseInfo && can('glass_order:receive') && (
              <Button variant="outline" icon={<Pencil size={16} />} onClick={() => setEditing(true)}>Sửa giá mua</Button>
            )}
          </div>
          <GlassPanesDetailTable items={order.items || []} />
          <GlassPurchaseInfoDrawer order={editing ? order : null} onClose={() => setEditing(false)} />
        </div>
      )}
    </TabState>
  );
}
