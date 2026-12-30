'use client';

import { Skeleton } from '@/components';
import { Button, DrawerSection, Tag } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { ReceiptType, WarehouseReceiptItem } from '@/types';
import { money, num } from '../format';

interface Props {
  receiptType: ReceiptType;
  items: WarehouseReceiptItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

// Danh sách vật tư của phiếu; phiếu gốc đã bị trả / nhập lại hiện thêm số đã trả và số chờ duyệt
export function ReceiptItems({ receiptType, items, loading, error, onRetry }: Props) {
  const isExport = receiptType === 'export';
  const returnedLabel = isExport ? 'Đã nhập lại' : 'Đã trả';
  const pendingLabel = isExport ? 'Chờ duyệt nhập lại' : 'Chờ duyệt trả';
  // Dòng cân kho: tồn máy lúc đếm và số đếm được (tồn máy cộng / trừ chênh lệch của phiếu)
  const countInfo = (it: WarehouseReceiptItem) => (
    <>
      {it.systemStock != null && (
        <p className="text-xs tabular-nums text-slate-600">
          Tồn máy {num(it.systemStock)} → thực tế {num(it.systemStock + (isExport ? -it.quantity : it.quantity))} {toDisplayUnit(it.unit)}
        </p>
      )}
      {it.note && <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{it.note}</p>}
    </>
  );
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
    const tags = (it: WarehouseReceiptItem) => (
      <>
        {it.isNewItem && <Tag tone="amber">Vật tư mới, tạo khi duyệt</Tag>}
        {it.inputPriceMode === 'per_kg' && (
          <Tag tone="blue">{it.inputUnitPrice != null ? `Nhập theo kg · ${money(it.inputUnitPrice)}/kg` : 'Nhập theo kg'}</Tag>
        )}
        {it.originalInvoiceNumber && <Tag tone="blue">{`HĐ gốc ${it.originalInvoiceNumber}`}</Tag>}
        {it.returnVatAmount > 0 && <Tag tone="slate">{`Thuế ${money(it.returnVatAmount)}`}</Tag>}
        {!!it.offcutLengthMm && <Tag tone="violet">{`Nhôm thừa ${it.offcutLengthMm} mm`}</Tag>}
        {it.returnedQuantity > 0 && <Tag tone="orange">{`${returnedLabel} ${num(it.returnedQuantity)}`}</Tag>}
        {it.pendingReturnQuantity > 0 && <Tag tone="amber">{`${pendingLabel} ${num(it.pendingReturnQuantity)}`}</Tag>}
      </>
    );
    body = (
      <div className="overflow-hidden rounded-block border border-slate-200/80">
        {/* Từ md: mỗi vật tư một dòng theo cột */}
        <table className="hidden w-full text-sm md:table">
          <caption className="sr-only">Vật tư của phiếu</caption>
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr className="[&>th]:whitespace-nowrap [&>th]:px-2.5 [&>th]:py-2 [&>th]:font-medium">
              <th className="w-10 text-center">STT</th>
              <th className="text-left">Mã</th>
              <th className="w-full text-left">Tên vật tư</th>
              <th className="text-right">Số lượng</th>
              <th className="text-center">ĐVT</th>
              <th className="text-right">Đơn giá</th>
              <th className="text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((it, idx) => (
              <tr key={it.id ?? idx} className="transition-colors hover:bg-slate-50 [&>td]:px-2.5 [&>td]:py-2">
                <td className="text-center text-xs tabular-nums text-slate-400">{idx + 1}</td>
                <td className="whitespace-nowrap font-mono text-xs font-medium text-primary">{it.itemCode}</td>
                <td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-slate-900 [overflow-wrap:anywhere]">{it.itemName}</span>
                    {tags(it)}
                  </div>
                  {countInfo(it)}
                </td>
                <td className="whitespace-nowrap text-right tabular-nums text-slate-900">{num(it.quantity)}</td>
                <td className="whitespace-nowrap text-center text-slate-500">{toDisplayUnit(it.unit)}</td>
                <td className="whitespace-nowrap text-right tabular-nums text-slate-600">{money(it.unitPrice)}</td>
                <td className="whitespace-nowrap text-right font-semibold tabular-nums text-slate-900">{money(it.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Điện thoại: giữ dạng thẻ vì không đủ chỗ cho cột */}
        <ul className="divide-y divide-slate-100 md:hidden">
          {items.map((it, idx) => (
            <li key={it.id ?? idx} className="flex flex-col gap-1 p-3">
              <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{it.itemName}</p>
              <p className="flex flex-wrap items-center gap-1.5">
                <Tag tone="blue">{it.itemCode}</Tag>
                {tags(it)}
              </p>
              <p className="text-xs tabular-nums text-slate-500">
                {num(it.quantity)} {toDisplayUnit(it.unit)} × {money(it.unitPrice)} ={' '}
                <strong className="font-semibold text-slate-900">{money(it.totalPrice)}</strong>
              </p>
              {countInfo(it)}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <DrawerSection title={`Vật tư (${items.length})`}>{body}</DrawerSection>;
}
