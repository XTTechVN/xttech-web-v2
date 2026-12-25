'use client';

import { Input } from '@/components';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseReceiptItem } from '@/types';
import { cn } from '@/utils/cn';
import { money, num } from '../format';
import { lineReturnTotal, lockReason, parseReturnQty, returnSources, type ReturnSource } from './return-utils';

interface Props {
  item: WarehouseReceiptItem;
  /** Số lượng đang nhập, khóa theo nguồn */
  values: Record<string, string>;
  errors: Record<string, string>;
  /** Hóa đơn phiếu đang lấy hàng; hóa đơn khác bị khóa */
  invoice: ReturnSource | null;
  onChange: (key: string, value: string) => void;
}

const CELL = 'min-w-0 lg:border-t lg:border-slate-100 lg:px-2 lg:py-2 lg:align-middle';
const LABEL = 'mb-0.5 block text-xs text-slate-500 lg:sr-only';
const NUMBER_CELL = cn(CELL, 'lg:text-right tabular-nums text-sm text-slate-700');
const NUMBER_INPUT =
  'h-9 px-2 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

// Một dòng vật tư của phiếu gốc: từ 1024px là một hàng bảng, nhỏ hơn xếp thành thẻ 2 cột
export function SupplierReturnLine({ item, values, errors, invoice, onChange }: Props) {
  const locked = lockReason(item, 'supplier');
  const unit = toDisplayUnit(item.unit);
  const sources = locked ? [] : returnSources(item, 'supplier');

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
      {/* Gộp 3 cột Đơn giá, SL trả, Thành tiền: mỗi nguồn hàng một hàng con */}
      <td className={cn(CELL, 'col-span-2')} colSpan={3}>
        {locked ? (
          <p className="text-xs text-amber-700 lg:text-right">{locked}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-100">
            {sources.map((source) => {
              const value = values[source.key] ?? '';
              const qty = parseReturnQty(value);
              const subtotal = qty > 0 ? lineReturnTotal(qty, source.unitPrice) : 0;
              const blocked = !!source.taxInvoiceId && !!invoice && invoice.taxInvoiceId !== source.taxInvoiceId;
              const named = sources.length > 1 || !!source.taxInvoiceId;
              return (
                <li key={source.key} className="flex flex-col gap-1.5 py-2 first:pt-0 last:pb-0 lg:grid lg:grid-cols-[6rem_10rem_6.5rem] lg:items-center lg:gap-x-4">
                  {named && (
                    <p className="text-xs font-medium text-slate-700 lg:col-span-3">
                      {source.label}
                      <span className="font-normal tabular-nums text-slate-500"> · tối đa {num(source.max)} {unit}</span>
                    </p>
                  )}
                  <p className="flex items-center justify-between text-sm tabular-nums text-slate-700 lg:block lg:text-right">
                    <span className={cn(LABEL, 'mb-0')}>Đơn giá</span>
                    <span>{money(source.unitPrice)}</span>
                  </p>
                  <div>
                    <span className={LABEL}>Số lượng trả ({unit})</span>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      fullWidth
                      className={NUMBER_INPUT}
                      aria-label={`Số lượng trả: ${item.itemName}${named ? `, ${source.label}` : ''}`}
                      placeholder="0"
                      disabled={blocked}
                      value={value}
                      error={errors[source.key]}
                      onChange={(e) => onChange(source.key, e.target.value)}
                    />
                  </div>
                  <p className="flex items-center justify-between lg:block lg:text-right">
                    <span className={cn(LABEL, 'mb-0')}>Thành tiền</span>
                    <strong className={cn('text-sm font-semibold tabular-nums', subtotal > 0 ? 'text-slate-900' : 'text-slate-400')}>
                      {subtotal > 0 ? money(subtotal) : '–'}
                    </strong>
                  </p>
                  {blocked && (
                    <p className="text-xs text-amber-700 lg:col-span-3">
                      Phiếu đang lấy hàng của HĐ {invoice.invoiceNumber}. Muốn trả hóa đơn này thì lập phiếu khác.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </td>
    </tr>
  );
}
