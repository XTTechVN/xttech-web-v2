'use client';

import { Input } from '@/components';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseReceiptItem } from '@/types';
import { cn } from '@/utils/cn';
import { money, num } from '../format';
import { lineReturnTotal, lockReason, parseReturnQty } from './return-utils';

interface Props {
  item: WarehouseReceiptItem;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

const CELL = 'min-w-0 lg:border-t lg:border-slate-100 lg:px-2 lg:py-2 lg:align-middle';
const LABEL = 'mb-0.5 block text-xs text-slate-500 lg:sr-only';
const NUMBER_CELL = cn(CELL, 'lg:text-right tabular-nums text-sm text-slate-700');
const NUMBER_INPUT =
  'h-9 px-2 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

// Một dòng vật tư của phiếu gốc: từ 1024px là một hàng bảng, nhỏ hơn xếp thành thẻ 2 cột
export function SupplierReturnLine({ item, value, error, onChange }: Props) {
  const locked = lockReason(item, 'supplier');
  const unit = toDisplayUnit(item.unit);
  const qty = locked ? 0 : parseReturnQty(value);
  const subtotal = qty > 0 ? lineReturnTotal(qty, item.unitPrice) : 0;

  return (
    <tr className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-center gap-x-3 gap-y-2 rounded-block border border-slate-200/80 p-3 lg:table-row lg:rounded-none lg:border-0 lg:p-0">
      <td className={cn(CELL, 'col-span-2')}>
        <span className={LABEL}>Mã vật tư</span>
        <span className="block truncate font-mono text-xs font-medium text-slate-700" title={item.itemCode}>
          {item.itemCode}
        </span>
      </td>
      <td className={cn(CELL, 'col-span-2')}>
        <span className={LABEL}>Tên vật tư</span>
        <span className="block truncate text-sm font-medium text-slate-900" title={item.itemName}>
          {item.itemName}
        </span>
      </td>
      <td className={cn(CELL, 'text-sm text-slate-700')}>
        <span className={LABEL}>ĐVT</span>
        <span>{unit}</span>
      </td>
      <td className={NUMBER_CELL}>
        <span className={LABEL}>Đã nhập</span>
        <span>{num(item.quantity)}</span>
      </td>
      <td className={NUMBER_CELL}>
        <span className={LABEL}>Đã trả</span>
        <span>{num(item.returnedQuantity)}</span>
      </td>
      <td className={NUMBER_CELL}>
        <span className={LABEL}>Chờ duyệt</span>
        <span>{num(item.pendingReturnQuantity)}</span>
      </td>
      <td className={cn(NUMBER_CELL, 'font-medium text-slate-900')}>
        <span className={LABEL}>Còn trả được</span>
        <span>{num(item.returnableQuantity)}</span>
      </td>
      <td className={NUMBER_CELL}>
        <span className={LABEL}>Tồn khả dụng</span>
        <span>{item.availableStock == null ? '–' : num(item.availableStock)}</span>
      </td>
      <td className={cn(NUMBER_CELL, 'col-span-2 flex items-center justify-between whitespace-nowrap lg:table-cell lg:text-right')}>
        <span className={cn(LABEL, 'mb-0')}>Đơn giá</span>
        <span>{money(item.unitPrice)}</span>
      </td>
      <td className={cn(CELL, 'col-span-2')}>
        <span className={LABEL}>Số lượng trả ({unit})</span>
        {locked ? (
          <p className="text-xs text-amber-700 lg:text-right">{locked}</p>
        ) : (
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            fullWidth
            className={NUMBER_INPUT}
            aria-label={`Số lượng trả: ${item.itemName}`}
            placeholder="0"
            value={value}
            error={error}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </td>
      <td className={cn(CELL, 'col-span-2 flex items-center justify-between lg:table-cell lg:text-right')}>
        <span className={cn(LABEL, 'mb-0')}>Thành tiền</span>
        <strong className={cn('text-sm font-semibold tabular-nums', subtotal > 0 ? 'text-slate-900' : 'text-slate-400')}>
          {subtotal > 0 ? money(subtotal) : '–'}
        </strong>
      </td>
    </tr>
  );
}
