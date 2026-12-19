'use client';

import React from 'react';
import { Input } from '@/components';
import { Button } from '@/components-remake';
import { onlyDigits } from '@/utils/currency';
import {
  ADJUSTMENT_NOTE_MAX,
  type OverheadAdjustmentDraft,
} from './overhead-adjustments';

export interface OverheadAdjustmentRowProps {
  row: OverheadAdjustmentDraft;
  error?: string;
  /** Công trình ngoài bản xem trước: cho phép gỡ khỏi danh sách điều chỉnh */
  removable: boolean;
  onChange: (patch: Partial<OverheadAdjustmentDraft>) => void;
  onRemove: () => void;
}

const FIELD_LABEL = 'text-xs text-slate-500 lg:hidden';

/** Một dòng điều chỉnh: thẻ ở màn nhỏ, hàng lưới từ 1024px */
export function OverheadAdjustmentRow({ row, error, removable, onChange, onRemove }: OverheadAdjustmentRowProps) {
  return (
    <li className="space-y-2 p-3">
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.4fr)_9rem_minmax(0,1.6fr)_auto]">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 lg:min-h-10">
          <input
            type="checkbox"
            checked={row.included}
            onChange={(e) => onChange({ included: e.target.checked })}
            className="size-5 shrink-0 cursor-pointer accent-primary"
            aria-label={`Tham gia phân bổ: ${row.code}`}
          />
          <span className="min-w-0 text-sm [overflow-wrap:anywhere]">
            <span className="font-mono font-bold text-slate-900">{row.code}</span>
            <span className="ml-2 font-medium text-slate-800">{row.name}</span>
          </span>
        </label>

        <div className="flex flex-col gap-1">
          <span className={FIELD_LABEL}>Cơ sở nhập tay (giờ công, m²... không phải tiền)</span>
          <Input
            inputMode="numeric"
            maxLength={12}
            placeholder="Theo sổ cái"
            aria-label={`Cơ sở nhập tay của ${row.code}`}
            value={row.manualDriver}
            disabled={!row.included}
            onChange={(e) => onChange({ manualDriver: onlyDigits(e.target.value) })}
            className="min-h-11 text-right font-mono tabular-nums lg:min-h-10"
            fullWidth
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className={FIELD_LABEL}>Ghi chú</span>
          <Input
            maxLength={ADJUSTMENT_NOTE_MAX}
            placeholder="Lý do điều chỉnh"
            aria-label={`Ghi chú điều chỉnh của ${row.code}`}
            value={row.note}
            onChange={(e) => onChange({ note: e.target.value })}
            className="min-h-11 lg:min-h-10"
            fullWidth
          />
        </div>

        <div className="flex items-center">
          {removable && (
            <Button variant="ghost" onClick={onRemove}>
              Gỡ
            </Button>
          )}
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </li>
  );
}
