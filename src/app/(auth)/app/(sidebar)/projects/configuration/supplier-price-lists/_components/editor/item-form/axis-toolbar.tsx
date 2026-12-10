'use client';

import { ArrowLeftRight } from 'lucide-react';
import { IconAction, Select } from '@/components-remake';
import { PRICE_AXIS_MAP, PRICE_AXIS_OPTIONS } from '@/config';
import type { PriceAxis } from '@/types';

interface Props {
  xAxis: PriceAxis | null;
  yAxis: PriceAxis | null;
  readOnly: boolean;
  onAxisChange: (axis: 'x' | 'y', value: PriceAxis | null) => void;
  /** Đổi chỗ trục cột và trục hàng (kèm ngưỡng của ô giá) */
  onSwap: () => void;
}

/** Lựa chọn trục: bỏ trục đang dùng ở chiều kia; dữ liệu cũ đang trùng thì vẫn giữ để hiện đúng giá trị */
const optionsFor = (self: PriceAxis | null, other: PriceAxis | null) =>
  PRICE_AXIS_OPTIONS.filter((o) => o.value !== other || o.value === self);

function AxisPick({ tag, label, value, other, disabled, onChange }: {
  tag: string;
  label: string;
  value: PriceAxis | null;
  other: PriceAxis | null;
  disabled: boolean;
  onChange: (v: PriceAxis | null) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-slate-600">{tag}</span>
      <div className="w-44">
        <Select
          side
          label={label}
          labelClassName="sr-only"
          value={value ?? ''}
          options={optionsFor(value, other)}
          clearLabel="Không dùng"
          placeholder="Không dùng"
          disabled={disabled}
          onChange={(v) => onChange((v || null) as PriceAxis | null)}
        />
      </div>
    </div>
  );
}

// Thanh chọn trục một dòng phía trên bảng giá: "Cột" (trục X) và "Hàng" (trục Y), nút đổi chỗ hai trục. Điện thoại tự xuống dòng
export function AxisToolbar({ xAxis, yAxis, readOnly, onAxisChange, onSwap }: Props) {
  const sameAxis = !!xAxis && xAxis === yAxis;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <AxisPick tag="Cột" label="Trục cột (X)" value={xAxis} other={yAxis} disabled={readOnly} onChange={(v) => onAxisChange('x', v)} />
        <AxisPick tag="Hàng" label="Trục hàng (Y)" value={yAxis} other={xAxis} disabled={readOnly} onChange={(v) => onAxisChange('y', v)} />
        {!readOnly && (xAxis || yAxis) && (
          <IconAction label="Đổi chỗ cột và hàng" onClick={onSwap}>
            <ArrowLeftRight size={16} />
          </IconAction>
        )}
      </div>
      {sameAxis && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-800">
          Cột và hàng đang cùng là &quot;{PRICE_AXIS_MAP[xAxis]}&quot;: bảng giá không có nghĩa. Hãy đổi một trục.
        </p>
      )}
    </div>
  );
}
