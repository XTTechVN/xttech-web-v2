'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Chip } from '@/components-remake';
import type { SupplierPriceItem } from '@/types';
import { toPositiveInt } from '../editor.constants';
import { canMinAmount, canMinBillableQty } from './item-rules';

type MinMode = 'none' | 'qty' | 'amount';

interface Props {
  item: SupplierPriceItem;
  onChange: (patch: Partial<SupplierPriceItem>) => void;
}

const MAX_MIN_QTY = 999_999.99;

/** Chuỗi gõ (nhận dấu phẩy) → số dương làm tròn 2 chữ số; null khi rỗng / chưa đọc được */
const parseMinQty = (raw: string): number | null => {
  const text = raw.trim().replace(',', '.');
  if (text === '') return null;
  const value = Math.round(Number(text) * 100) / 100;
  return Number.isFinite(value) && value > 0 ? Math.min(MAX_MIN_QTY, value) : null;
};

const modeOf = (item: SupplierPriceItem): MinMode =>
  item.minBillableQty !== null ? 'qty' : item.minAmount !== null ? 'amount' : 'none';

// Mức tối thiểu chọn một trong ba: không dùng / số lượng (m² hoặc mét) / số tiền một bộ. Chỉ hiện lựa chọn hợp lệ theo luật BE
export function ItemFormMinimum({ item, onChange }: Props) {
  const allowQty = canMinBillableQty(item);
  const allowAmount = canMinAmount(item);
  // Chế độ vừa chọn nhưng chưa nhập số (item chưa mang giá trị nên không suy ra được); có giá trị thì luôn suy từ item,
  // nên nạp lại bản mới nhất / đổi mục không làm lệch lựa chọn
  const [pending, setPending] = useState<MinMode | null>(null);
  const [qtyText, setQtyText] = useState<string | null>(null);

  if (!allowQty && !allowAmount) return null;

  const derived = modeOf(item);
  const picked: MinMode = derived !== 'none' ? derived : (pending ?? 'none');
  // Lựa chọn cũ không còn hợp lệ (vừa đổi đơn vị / loại) thì coi như "không dùng"; giá trị đã được dọn ở handler đổi lựa chọn
  const mode: MinMode = (picked === 'qty' && !allowQty) || (picked === 'amount' && !allowAmount) ? 'none' : picked;
  const qtyUnit = item.unit === 'meter' ? 'm' : 'm²';

  const pick = (next: MinMode) => {
    setPending(next);
    setQtyText(null);
    onChange({ minBillableQty: next === 'qty' ? item.minBillableQty : null, minAmount: next === 'amount' ? item.minAmount : null });
  };

  return (
    <div className="flex flex-col gap-2 md:col-span-2">
      <p className="text-xs font-semibold text-slate-700">Mức tối thiểu</p>
      <div className="flex flex-wrap gap-1.5">
        <Chip selected={mode === 'none'} onClick={() => pick('none')}>
          Không dùng
        </Chip>
        {allowQty && (
          <Chip selected={mode === 'qty'} onClick={() => pick('qty')}>
            {`Số lượng (${qtyUnit})`}
          </Chip>
        )}
        {allowAmount && (
          <Chip selected={mode === 'amount'} onClick={() => pick('amount')}>
            Số tiền một bộ
          </Chip>
        )}
      </div>
      {mode === 'qty' && (
        <Input
          label={`Tính tối thiểu (${qtyUnit})`}
          inputMode="decimal"
          className="text-right font-mono tabular-nums"
          value={qtyText ?? (item.minBillableQty === null ? '' : String(item.minBillableQty).replace('.', ','))}
          placeholder="VD: 1,5"
          onChange={(e) => {
            setQtyText(e.target.value);
            onChange({ minBillableQty: parseMinQty(e.target.value) });
          }}
          onBlur={() => setQtyText(null)}
        />
      )}
      {mode === 'amount' && (
        <Input
          label="Tiền tối thiểu một bộ (VNĐ)"
          inputMode="numeric"
          className="text-right font-mono tabular-nums"
          value={item.minAmount ?? ''}
          onChange={(e) => onChange({ minAmount: toPositiveInt(e.target.value) })}
        />
      )}
    </div>
  );
}
