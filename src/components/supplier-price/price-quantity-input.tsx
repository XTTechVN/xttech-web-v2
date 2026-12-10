'use client';

import { useState } from 'react';
import { Input } from '@/components';
import type { PriceUnit } from '@/types';
import { clampPriceQuantity } from '@/utils/supplier-price';
import { formatQuantity } from './format';

interface Props {
  unit: PriceUnit;
  value: number;
  onChange: (quantity: number) => void;
}

// Ô số lượng của một hạng mục theo đơn vị: `m2` không hỏi (BE tính theo diện tích cửa), `meter` nhận số lẻ, còn lại số nguyên.
// Giữ chuỗi đang gõ cục bộ để gõ dở "1," không bị mất; chỉ báo lên khi đọc được số, rời ô thì hiện lại số đã chuẩn hóa
export function PriceQuantityInput({ unit, value, onChange }: Props) {
  const [text, setText] = useState<string | null>(null);

  if (unit === 'm2') {
    return <p className="pb-2 text-xs text-slate-500">Theo diện tích cửa</p>;
  }

  return (
    <Input
      label={unit === 'meter' ? 'Số mét' : 'SL'}
      inputMode={unit === 'meter' ? 'decimal' : 'numeric'}
      className="tabular-nums text-right"
      value={text ?? formatQuantity(value)}
      onChange={(e) => {
        setText(e.target.value);
        const next = clampPriceQuantity(unit, e.target.value);
        if (next !== null) onChange(next);
      }}
      onBlur={() => setText(null)}
    />
  );
}
