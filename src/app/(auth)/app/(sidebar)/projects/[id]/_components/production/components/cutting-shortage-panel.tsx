'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, ShoppingCart } from 'lucide-react';
import { getWarehouseItems, getWarehouseSuppliers } from '@/actions';
import { Button } from '@/components';
import queryClient from '@/utils/query';
import type { ShortageItemDetail } from '@/types';
import ReceiptFormDrawer from '../../../../../warehouse/_components/receipts/receipt-form-drawer';
import {
  buildShortagePurchaseItems,
  getPurchasableShortages,
} from '../../../../../warehouse/_utils/shortage-purchase';
import { toDisplayUnit } from '../../../../../warehouse/_utils/unit-mapping';

interface CuttingShortagePanelProps {
  projectId: number;
  orderId: number;
  shortages: ShortageItemDetail[];
  isLoading: boolean;
  onOpenReceipt?: () => void;
}

// Giống Kho: liệt kê vật tư thiếu / chưa khai báo và cho lập phiếu mua bù ngay tại đây
export function CuttingShortagePanel({
  projectId,
  orderId,
  shortages,
  isLoading,
  onOpenReceipt,
}: CuttingShortagePanelProps) {
  const [internalReceiptOpen, setInternalReceiptOpen] = useState(false);
  const isReceiptOpen = onOpenReceipt ? false : internalReceiptOpen;

  const { data: itemsData, isPending: itemsPending } = useQuery({
    queryKey: ['warehouse', 'items-for-receipt'],
    queryFn: () => getWarehouseItems({ limit: 200 }),
    enabled: isReceiptOpen,
  });
  const { data: suppliersData, isPending: suppliersPending } = useQuery({
    queryKey: ['warehouse', 'suppliers-for-receipt'],
    queryFn: () => getWarehouseSuppliers({ limit: 100 }),
    enabled: isReceiptOpen,
  });

  if (isLoading) return <p className="text-xs text-slate-400">Đang kiểm tra tồn kho...</p>;

  if (shortages.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
        <CheckCircle2 size={14} /> Kho đủ vật tư cho lệnh này, có thể tạo phiếu xuất kho.
      </div>
    );
  }

  const purchasableCount = getPurchasableShortages(shortages).length;
  const hasUnconfigured = purchasableCount < shortages.length;

  return (
    <div className="space-y-2 rounded-control border border-red-200 bg-red-50/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
          <AlertTriangle size={14} /> Thiếu hụt / chưa khai báo {shortages.length} mặt hàng vật tư
        </span>
        <Button
          variant="primary"
          size="sm"
          disabled={purchasableCount === 0}
          leftIcon={<ShoppingCart size={14} />}
          className="bg-red-600 text-white hover:bg-red-700"
          onClick={() => (onOpenReceipt ? onOpenReceipt() : setInternalReceiptOpen(true))}
        >
          Lập Phiếu Mua Bù
        </Button>
      </div>

      <ul className="max-h-32 space-y-1 overflow-y-auto text-xs text-slate-700">
        {shortages.map((item) => (
          <li
            key={`${item.itemCode}-${item.colorId ?? ''}`}
            className="flex items-center justify-between gap-2"
          >
            <span className="min-w-0 truncate">
              <span className="tabular-nums font-semibold">{item.itemCode}</span> - {item.itemName}
              {item.colorName ? ` (${item.colorName})` : ''}
              {!item.itemId && item.isConfigured !== false && (
                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                  Chưa khai báo trong kho
                </span>
              )}
              {item.isConfigured === false && (
                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                  Chưa gán profile
                </span>
              )}
            </span>
            <span className="shrink-0 tabular-nums font-semibold text-red-600">
              +{item.shortageQty.toLocaleString('vi-VN')} {toDisplayUnit(item.unit)}
            </span>
          </li>
        ))}
      </ul>

      {hasUnconfigured && (
        <p className="text-xs text-amber-700">
          Thanh nhôm chưa gán profile không thể lập phiếu mua. Hãy hoàn tất cấu hình profile trong
          Door Studio.
        </p>
      )}

      <ReceiptFormDrawer
        isOpen={isReceiptOpen}
        onClose={() => setInternalReceiptOpen(false)}
        onSuccess={() => {
          setInternalReceiptOpen(false);
          queryClient.invalidateQueries({ queryKey: ['order_shortage', projectId, orderId] });
        }}
        loading={itemsPending || suppliersPending}
        items={itemsData?.items ?? []}
        suppliers={suppliersData?.items ?? []}
        initialItems={buildShortagePurchaseItems(shortages, `#${projectId}`)}
      />
    </div>
  );
}

