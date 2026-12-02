'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components';
import { DrawerSection, IconAction, Select } from '@/components-remake';
import { PRICE_AXIS_OPTIONS } from '@/config';
import type { PriceAxis } from '@/types';
import type { ItemSectionProps } from './item-form-basic';
import { addVariant, clearAxisValues, removeVariant, updateVariant } from './tier-utils';

// Mục 2: trục tra giá (X = cột, Y = hàng) và các biến thể (lựa chọn) của mục
export function ItemFormAxes({ item, onChange }: ItemSectionProps) {
  const setAxis = (axis: 'x' | 'y', value: string) => {
    const next = (value || null) as PriceAxis | null;
    if (axis === 'x') onChange({ xAxis: next, tiers: next ? item.tiers : clearAxisValues(item.tiers, 'x') });
    else onChange({ yAxis: next, tiers: next ? item.tiers : clearAxisValues(item.tiers, 'y') });
  };

  return (
    <DrawerSection title="Trục tra giá và biến thể" hint="Trục X là cột, trục Y là hàng của lưới giá. Không chọn trục = giá cố định theo mục.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Select side label="Trục X (cột)" value={item.xAxis ?? ''} options={PRICE_AXIS_OPTIONS} clearLabel="Không dùng" onChange={(v) => setAxis('x', v)} />
        <Select side label="Trục Y (hàng)" value={item.yAxis ?? ''} options={PRICE_AXIS_OPTIONS} clearLabel="Không dùng" onChange={(v) => setAxis('y', v)} />
        <div className="md:col-span-2">
          <Input
            label="Tên nhóm biến thể"
            value={item.variantLabel ?? ''}
            maxLength={60}
            placeholder="VD: Khung bao, Màu sắc"
            onChange={(e) => onChange({ variantLabel: e.target.value || null })}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <p className="text-xs font-semibold text-slate-700">Biến thể (mỗi biến thể có lưới giá riêng)</p>
        {item.variants.length === 0 && <p className="text-sm text-slate-500">Chưa có biến thể: mục dùng một lưới giá duy nhất.</p>}
        {item.variants.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label={`Mã biến thể ${i + 1}`}
              className="w-32 font-mono"
              value={v.key}
              maxLength={40}
              placeholder="Mã"
              onChange={(e) => onChange(updateVariant(item, i, { ...v, key: e.target.value.trim() }))}
            />
            <div className="min-w-0 flex-1">
              <Input
                aria-label={`Nhãn biến thể ${i + 1}`}
                value={v.label}
                maxLength={120}
                placeholder="Nhãn hiển thị"
                onChange={(e) => onChange(updateVariant(item, i, { ...v, label: e.target.value }))}
              />
            </div>
            <IconAction label={`Xóa biến thể ${i + 1}`} danger onClick={() => onChange(removeVariant(item, i))}>
              <Trash2 size={16} />
            </IconAction>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange(addVariant(item))}
          className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm font-medium text-primary md:hover:underline"
        >
          <Plus size={14} aria-hidden /> Thêm biến thể
        </button>
      </div>
    </DrawerSection>
  );
}
