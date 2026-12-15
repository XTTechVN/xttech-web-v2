'use client';

import { Checkbox, Input } from '@/components';
import { Tag } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseReceiptItem } from '@/types';
import { cn } from '@/utils/cn';
import { money, num } from '../format';
import { lineReturnTotal, lockReason, parseReturnQty } from './return-utils';

interface Props {
  item: WarehouseReceiptItem;
  /** Số lượng đang nhập; đề-xê: khác rỗng = đã chọn trả nguyên thanh */
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

// Cột dùng chung cho hàng tiêu đề và từng dòng (từ lg)
const COLUMNS = 'lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)_5rem_4.5rem_6rem_8rem_6.5rem] lg:items-center lg:gap-2';

export function IssueReturnHead() {
  return (
    <div className={cn('hidden border-b border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500', COLUMNS)} aria-hidden>
      <span>Mã</span>
      <span>Tên vật tư</span>
      <span className="text-right">Đã xuất</span>
      <span className="text-right">Còn trả</span>
      <span className="text-right">Đơn giá</span>
      <span className="text-center">Nhập lại</span>
      <span className="text-right">Thành tiền</span>
    </div>
  );
}

// Một dòng vật tư của phiếu xuất gốc trong ngăn nhập lại kho; từ lg nằm trên một hàng theo cột
export function IssueReturnLine({ item, value, error, onChange }: Props) {
  const locked = lockReason(item, 'issue');
  const unit = toDisplayUnit(item.unit);
  const isOffcut = !!item.offcutId;
  const qty = locked || !value ? 0 : isOffcut ? item.quantity : parseReturnQty(value);

  return (
    <li className={cn('flex flex-col gap-2 p-3 lg:py-2', COLUMNS, locked && 'bg-slate-50 text-slate-400')}>
      <div className="min-w-0 lg:order-2">
        <p className={cn('text-sm font-medium [overflow-wrap:anywhere]', locked ? 'text-slate-500' : 'text-slate-900')}>{item.itemName}</p>
        {locked && <p className="text-xs text-amber-700">{locked}</p>}
      </div>
      <p className="flex flex-wrap items-center gap-1.5 lg:order-1">
        <Tag tone="blue">{item.itemCode}</Tag>
        {!!item.offcutLengthMm && <Tag tone="violet">{`Nhôm thừa ${item.offcutLengthMm} mm`}</Tag>}
      </p>
      <p className="text-xs tabular-nums text-slate-500 lg:hidden">
        Đã xuất {num(item.quantity)} {unit}
        {item.returnedQuantity > 0 && ` · Đã nhập lại ${num(item.returnedQuantity)}`}
        {item.pendingReturnQuantity > 0 && ` · Chờ duyệt ${num(item.pendingReturnQuantity)}`}
        {` · Còn trả được ${num(item.returnableQuantity)} · ${money(item.unitPrice)}`}
      </p>
      <span className="hidden text-right text-sm tabular-nums lg:order-3 lg:block">
        {num(item.quantity)} {unit}
      </span>
      {/* Số đã nhập lại / chờ duyệt đã bị trừ khỏi số còn trả, xem khi rê chuột */}
      <span
        className="hidden text-right text-sm font-semibold tabular-nums lg:order-4 lg:block"
        title={`Đã nhập lại ${num(item.returnedQuantity)} · Chờ duyệt ${num(item.pendingReturnQuantity)}`}
      >
        {num(item.returnableQuantity)}
      </span>
      <span className="hidden text-right text-sm tabular-nums lg:order-5 lg:block">{money(item.unitPrice)}</span>
      <div className="flex items-start justify-between gap-3 lg:contents">
        <div className="w-40 lg:order-6 lg:flex lg:w-auto lg:justify-center">
          {locked ? (
            <span className="hidden text-sm lg:inline">–</span>
          ) : isOffcut ? (
            <Checkbox
              label="Trả nguyên thanh"
              labelClassName="min-h-11 md:min-h-10"
              error={error}
              checked={!!value}
              onChange={(e) => onChange(e.target.checked ? String(item.quantity) : '')}
            />
          ) : (
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              fullWidth
              className="h-11 px-2 text-right tabular-nums md:h-10 lg:h-9"
              aria-label={`Số lượng nhập lại (${unit}): ${item.itemName}`}
              placeholder="0"
              value={value}
              error={error}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
        <strong
          className={cn(
            'flex min-h-11 items-center justify-end text-sm font-semibold tabular-nums md:min-h-10 lg:order-7 lg:min-h-0',
            qty > 0 ? 'text-slate-900' : 'text-slate-400',
          )}
        >
          {qty > 0 ? money(lineReturnTotal(qty, item.unitPrice)) : '–'}
        </strong>
      </div>
    </li>
  );
}
