'use client';

import { Trash2 } from 'lucide-react';
import { Input } from '@/components';
import { IconAction, Select } from '@/components-remake';
import type { WarehouseItem } from '@/types';
import { cn } from '@/utils/cn';
import { money } from '../utils/format';
import { ItemPicker } from './item-picker';
import { toLibraryValue, type ReceiptLibrary } from './library-rows';
import { ReceiptColorField } from './receipt-color-field';
import { itemPatch, rowTotal, UNLINKED, type FormRow } from './receipt-rows';
import { ReceiptStockCell } from './receipt-stock-cell';
import { RECEIPT_UNIT_OPTIONS } from './receipt.constants';

interface Props {
  row: FormRow;
  /** Số thứ tự dòng, bắt đầu từ 1 */
  index: number;
  items: WarehouseItem[];
  /** Thư viện chọn được trên phiếu nhập */
  library?: ReceiptLibrary;
  colorListId: string;
  removable: boolean;
  /** Trả hàng NCC: chỉ chọn vật tư trong kho; mã, tên, đơn vị, đơn giá chỉ đọc */
  returnMode?: boolean;
  onPatch: (patch: Partial<FormRow>) => void;
  onRemove: () => void;
}

const CELL = 'min-w-0 lg:border-t lg:border-slate-100 lg:px-2 lg:py-2 lg:align-middle';
const LABEL = 'mb-1 block text-xs font-medium text-slate-500 lg:sr-only';
const NUMBER = 'px-2 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';
const numberInput = { type: 'number', inputMode: 'decimal', min: 0, step: 'any', fullWidth: true } as const;

// Một dòng vật tư: từ 1024px là hàng của bảng, nhỏ hơn xếp thành thẻ 2 cột
export function ReceiptRow({ row, index, items, library, colorListId, removable, returnMode, onPatch, onRemove }: Props) {
  const pickItem = (i: WarehouseItem) =>
    onPatch({
      ...itemPatch(i),
      colorName: i.colorName || row.colorName || '',
      unitPrice: i.costPrice > 0 ? i.costPrice : row.unitPrice,
    });

  // Đơn vị lạ (từ file Excel hoặc dữ liệu cũ) vẫn phải hiện đúng trên nút
  const units = RECEIPT_UNIT_OPTIONS.some((o) => o.value === row.unit)
    ? RECEIPT_UNIT_OPTIONS
    : [{ value: row.unit, label: row.unit }, ...RECEIPT_UNIT_OPTIONS];

  // Vật tư lấy từ kho thì khóa mã và tên; gõ vào dòng chưa chọn nghĩa là nhập tay vật tư mới
  const locked = returnMode || (!row.manual && !!row.itemId);
  const missingCost = returnMode && !!row.itemId && !(Number(row.unitPrice) > 0);

  const textCell = (key: 'itemCode' | 'itemName', label: string, placeholder: string) => (
    <td className={cn(CELL, 'col-span-2')}>
      <label className="block">
        <span className={LABEL}>
          {label} *<span className="sr-only"> dòng {index}</span>
        </span>
        <Input
          fullWidth
          className={cn('px-2', locked && 'bg-slate-50 text-slate-600')}
          readOnly={locked}
          title={row[key] || undefined}
          placeholder={placeholder}
          value={row[key]}
          onChange={(e) => onPatch(key === 'itemCode' ? { ...UNLINKED, itemCode: e.target.value } : { itemName: e.target.value, manual: true })}
        />
      </label>
    </td>
  );

  return (
    <tr className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-end gap-3 rounded-block border border-slate-200/80 p-3 lg:table-row lg:rounded-none lg:border-0 lg:p-0">
      <td className={cn(CELL, 'col-span-2')}>
        <ItemPicker
          rowNumber={index}
          items={items}
          selectedId={row.itemId}
          libraryOptions={library?.options}
          libraryValue={row.library && toLibraryValue(row.library)}
          manual={row.manual}
          allowManual={!returnMode}
          onPick={pickItem}
          onPickLibrary={(value) => {
            const patch = library?.pick(value);
            if (patch) onPatch(patch);
          }}
          onManual={() => onPatch(UNLINKED)}
        />
      </td>
      {textCell('itemCode', 'Mã vật tư', 'Mã VT')}
      {textCell('itemName', 'Tên vật tư', 'Tên quy cách vật tư')}
      <td className={cn(CELL, 'col-span-2')}>
        <ReceiptColorField row={row} index={index} library={library} colorListId={colorListId} onPatch={onPatch} />
      </td>
      <td className={CELL}>
        <Select
          label="Đơn vị"
          labelClassName="lg:sr-only"
          menuMinWidth={240}
          value={row.unit}
          disabled={returnMode}
          options={units}
          onChange={(unit) => onPatch({ unit })}
        />
      </td>
      <td className={cn(CELL, 'self-center lg:text-right')}>
        <span className={LABEL}>Tồn kho</span>
        <ReceiptStockCell row={row} items={items} />
      </td>
      <td className={cn(CELL, 'max-lg:col-span-2')}>
        <label className="block">
          <span className={LABEL}>
            Số lượng ({row.unit})<span className="sr-only"> dòng {index}</span>
          </span>
          <Input {...numberInput} className={NUMBER} value={row.quantity} onChange={(e) => onPatch({ quantity: e.target.value })} />
        </label>
      </td>
      <td className={cn(CELL, 'col-span-2')}>
        <label className="block">
          <span className={LABEL}>
            Đơn giá (đ)<span className="sr-only"> dòng {index}</span>
          </span>
          <Input
            {...numberInput}
            className={cn(NUMBER, returnMode && 'bg-slate-50 text-slate-600')}
            readOnly={returnMode}
            value={row.unitPrice}
            onChange={(e) => onPatch({ unitPrice: e.target.value })}
          />
        </label>
        {missingCost && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            Chưa có giá vốn
          </p>
        )}
      </td>
      <td className={cn(CELL, 'self-center lg:text-right')}>
        <span className={LABEL}>Thành tiền</span>
        <strong className="text-sm font-semibold wrap-anywhere tabular-nums text-slate-900">{money(rowTotal(row))}</strong>
      </td>
      <td className={cn(CELL, 'justify-self-end lg:px-1')}>
        <IconAction label={`Xóa dòng ${index}`} danger disabled={!removable} className="disabled:cursor-not-allowed disabled:opacity-40" onClick={onRemove}>
          <Trash2 size={16} />
        </IconAction>
      </td>
    </tr>
  );
}
