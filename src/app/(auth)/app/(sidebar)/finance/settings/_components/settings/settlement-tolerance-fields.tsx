'use client';

import { CurrencyInput, Input } from '@/components';

export interface SettlementTolerance {
  percent: string;
  amount: number;
  invoiceCap: number;
}

interface Props {
  value: SettlementTolerance;
  onChange: (value: SettlementTolerance) => void;
}

/** Dung sai khi đối chiếu hóa đơn mua với phiếu kho; vượt thì bắt ghi chú */
export function SettlementToleranceFields({ value, onChange }: Props) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 text-xs font-bold text-slate-900">Dung sai đối chiếu hóa đơn mua</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Input
          label="Dung sai mỗi dòng (%)"
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="0.01"
          value={value.percent}
          onChange={(e) => onChange({ ...value, percent: e.target.value })}
          fullWidth
        />
        <CurrencyInput label="Dung sai mỗi dòng (VNĐ)" value={value.amount} onChange={(amount) => onChange({ ...value, amount })} fullWidth />
        <CurrencyInput label="Trần lệch cả hóa đơn (VNĐ)" value={value.invoiceCap} onChange={(invoiceCap) => onChange({ ...value, invoiceCap })} fullWidth />
      </div>
    </fieldset>
  );
}
