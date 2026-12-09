'use client';

import { Skeleton } from '@/components';
import { Button, DrawerSection, Tag } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseReceiptItem } from '@/types';
import { money, num } from '../format';

interface Props {
  items: WarehouseReceiptItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

// Danh sách vật tư của phiếu; phiếu nhập đã bị trả hàng hiện thêm số đã trả và số chờ duyệt
export function ReceiptItems({ items, loading, error, onRetry }: Props) {
  let body;
  if (loading && !items.length) {
    body = (
      <div className="flex flex-col gap-2" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-block" />
        ))}
      </div>
    );
  } else if (error && !items.length) {
    body = (
      <div className="flex flex-col items-center gap-2 py-4">
        <p className="text-sm text-slate-500">Không tải được danh sách vật tư.</p>
        <Button variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    );
  } else if (!items.length) {
    body = <p className="py-4 text-center text-sm text-slate-500">Phiếu không có mặt hàng.</p>;
  } else {
    body = (
      <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
        {items.map((it, idx) => (
          <li key={it.id ?? idx} className="flex flex-col gap-1 p-3">
            <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{it.itemName}</p>
            <p className="flex flex-wrap items-center gap-1.5">
              <Tag tone="blue">{it.itemCode}</Tag>
              {it.isNewItem && <Tag tone="amber">Vật tư mới, tạo khi duyệt</Tag>}
              {!!it.offcutLengthMm && <Tag tone="violet">{`Nhôm thừa ${it.offcutLengthMm} mm`}</Tag>}
              {it.returnedQuantity > 0 && <Tag tone="orange">{`Đã trả ${num(it.returnedQuantity)}`}</Tag>}
              {it.pendingReturnQuantity > 0 && <Tag tone="amber">{`Chờ duyệt trả ${num(it.pendingReturnQuantity)}`}</Tag>}
            </p>
            <p className="text-xs tabular-nums text-slate-500">
              {num(it.quantity)} {toDisplayUnit(it.unit)} × {money(it.unitPrice)} ={' '}
              <strong className="font-semibold text-slate-900">{money(it.totalPrice)}</strong>
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return <DrawerSection title={`Vật tư (${items.length})`}>{body}</DrawerSection>;
}
