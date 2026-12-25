'use client';

import { CurrencyInput } from '@/components';
import { Button } from '@/components-remake';
import { formatCurrency } from '@/utils';

interface Props {
  value: number;
  onChange: (value: number) => void;
  referenceAmount?: number | null;
}

/** Ô "Tổng tiền chưa thuế" kèm số gợi ý (không tự điền) */
export function AmountField({ value, onChange, referenceAmount }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <CurrencyInput
        label="Tổng tiền chưa thuế"
        fullWidth
        inputMode="numeric"
        className="text-right font-mono tabular-nums"
        value={value || ''}
        onChange={onChange}
        placeholder="0"
      />
      {!!referenceAmount && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Gợi ý theo đơn giá: <strong className="tabular-nums text-slate-900">{formatCurrency(referenceAmount)}</strong>
          </span>
          <Button variant="outline" onClick={() => onChange(Math.round(referenceAmount))}>Dùng số này</Button>
        </div>
      )}
    </div>
  );
}
