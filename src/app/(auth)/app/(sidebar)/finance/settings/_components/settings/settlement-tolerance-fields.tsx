'use client';

import { ChevronRight } from 'lucide-react';
import { CurrencyInput, Input } from '@/components';

export interface SettlementTolerance {
  percent: string;
  amount: number;
  invoiceCap: number;
  lumpThreshold: number;
  weightPercent: string;
  yearEndThreshold: number;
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
      <details className="group mt-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-xs font-bold text-slate-900 md:min-h-10 [&::-webkit-details-marker]:hidden">
          <ChevronRight size={14} className="flex-none text-slate-500 transition-transform group-open:rotate-90" aria-hidden="true" />
          Nâng cao
        </summary>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1">
            <CurrencyInput
              label="Ngưỡng gom vào giá vốn 632 (VNĐ)"
              value={value.lumpThreshold}
              onChange={(lumpThreshold) => onChange({ ...value, lumpThreshold })}
              fullWidth
            />
            <p className="text-xs text-slate-500">
              Chênh lệch của hàng đã xuất dùng không quá mức này thì ghi gộp một dòng 632, không chia theo công trình. Nhập 0 để không gộp.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <Input
              label="Mức lệch so với barem (%)"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.01"
              value={value.weightPercent}
              onChange={(e) => onChange({ ...value, weightPercent: e.target.value })}
              fullWidth
            />
            <p className="text-xs text-slate-500">Số kg trên hóa đơn lệch số kg tính theo barem quá mức này thì được cảnh báo.</p>
          </div>
          <div className="flex flex-col gap-1">
            <CurrencyInput
              label="Ngưỡng cảnh báo cuối năm (VNĐ)"
              value={value.yearEndThreshold}
              onChange={(yearEndThreshold) => onChange({ ...value, yearEndThreshold })}
              fullWidth
            />
            <p className="text-xs text-slate-500">Chênh lệch từ mức này mà rơi sang năm khác thì nhắc kế toán trưởng xem lại.</p>
          </div>
        </div>
      </details>
    </fieldset>
  );
}
