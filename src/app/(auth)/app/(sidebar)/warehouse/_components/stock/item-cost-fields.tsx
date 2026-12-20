'use client';

import { Input } from '@/components';
import type { WarehouseItem } from '@/types';
import { money } from '../format';

interface Props {
  /** Có khi đang sửa mặt hàng */
  item?: WarehouseItem;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

// Chưa có phiếu duyệt thì giá tồn đầu và giá vốn là một, nhập một ô; đã khóa thì cả hai chỉ đọc
export function ItemCostFields({ item, value, error, onChange }: Props) {
  if (item?.costPriceLocked) {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
          <Input label="Giá tồn đầu" fullWidth readOnly disabled value={item.openingUnitCost == null ? '–' : money(item.openingUnitCost)} />
          <Input label="Giá vốn bình quân" fullWidth readOnly disabled value={money(item.costPrice)} />
        </div>
        <p className="text-xs text-slate-500">Đã có phiếu duyệt nên không sửa tay được.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        label="Giá tồn đầu (đ)"
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        fullWidth
        value={value}
        error={error}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-xs text-slate-500">Giá của số tồn khai ban đầu, không đổi theo lần nhập sau.</p>
    </div>
  );
}
