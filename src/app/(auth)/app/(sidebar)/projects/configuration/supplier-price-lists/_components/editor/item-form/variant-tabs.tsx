'use client';

import { Tabs } from '@/components-remake';
import type { SupplierPriceVariant } from '@/types';

interface Props {
  variants: SupplierPriceVariant[];
  /** Chỉ số biến thể đang soạn lưới giá */
  activeIndex: number;
  onChange: (index: number) => void;
  label?: string;
}

// Chọn biến thể ở đầu lưới giá (mỗi biến thể một lưới). Chỉ có một biến thể thì Tabs tự ẩn
export function VariantTabs({ variants, activeIndex, onChange, label }: Props) {
  return (
    <Tabs
      autoScroll={false}
      label={label ?? 'Biến thể của mục'}
      value={String(activeIndex)}
      onChange={(v) => onChange(Number(v))}
      tabs={variants.map((v, i) => ({ value: String(i), label: v.label || v.key || `Biến thể ${i + 1}` }))}
    />
  );
}
