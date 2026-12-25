'use client';

import { Input } from '@/components';
import { Select } from '@/components-remake';
import { RECEIPT_PRICE_INPUT_MODE_OPTIONS } from '@/config';
import type { ReceiptPriceInputMode } from '@/types';
import { cn } from '@/utils/cn';
import { money } from '../utils/format';
import { PER_UNIT, type FormRow, type KgSpec } from './receipt-rows';

interface Props {
  row: FormRow;
  /** Số thứ tự dòng, bắt đầu từ 1 */
  index: number;
  /** Có giá trị khi dòng là thanh profile đủ kg/m và chiều dài cây (chỉ trên phiếu nhập) */
  kgSpec: KgSpec | null;
  returnMode?: boolean;
  onPatch: (patch: Partial<FormRow>) => void;
}

// Ô đơn giá của một dòng; thanh profile được chọn nhập theo đ/cây hoặc đ/kg
export function ReceiptPriceCell({ row, index, kgSpec, returnMode, onPatch }: Props) {
  const perKg = !returnMode && row.inputPriceMode === 'per_kg';
  const missingCost = returnMode && !!row.itemId && !(Number(row.unitPrice) > 0);

  return (
    <>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-500 lg:sr-only">
          {perKg ? 'Đơn giá chưa VAT (đ/kg)' : 'Đơn giá chưa VAT (đ)'}
          <span className="sr-only"> dòng {index}</span>
        </span>
        <Input
          type="number"
          // Đơn giá kg máy chủ chỉ nhận số nguyên đồng
          inputMode={perKg ? 'numeric' : 'decimal'}
          min={0}
          step={perKg ? 1 : 'any'}
          onKeyDown={(e) => {
            if (perKg && ['.', ',', 'e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
          }}
          fullWidth
          className={cn(
            'px-2 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none',
            returnMode && 'bg-slate-50 text-slate-600',
          )}
          readOnly={returnMode}
          value={perKg ? (row.inputUnitPrice ?? '') : row.unitPrice}
          onChange={(e) => {
            const { value } = e.target;
            if (!perKg) onPatch({ unitPrice: value });
            else if (/^\d*$/.test(value)) onPatch({ inputUnitPrice: value });
          }}
        />
      </label>
      {!returnMode && (kgSpec || perKg) && (
        <Select
          label={`Cách nhập đơn giá dòng ${index}`}
          labelClassName="sr-only"
          menuMinWidth={180}
          value={row.inputPriceMode ?? 'per_unit'}
          options={RECEIPT_PRICE_INPUT_MODE_OPTIONS}
          onChange={(v) =>
            onPatch((v as ReceiptPriceInputMode) === 'per_kg' ? { inputPriceMode: 'per_kg', inputUnitPrice: '' } : PER_UNIT)
          }
        />
      )}
      {perKg && <p className="mt-1 text-right text-xs tabular-nums text-slate-500">Quy đổi: {money(Number(row.unitPrice) || 0)}/cây</p>}
      {missingCost && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          Chưa có giá vốn
        </p>
      )}
    </>
  );
}
