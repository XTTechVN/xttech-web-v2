'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { DrawerSection } from '@/components-remake';
import type { ItemSectionProps } from './item-form-basic';

const parsePrefixes = (raw: string): string[] =>
  raw
    .split(/[,\s;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

// Mục 4: tiền tố mã mẫu cửa NCC mà mục này áp dụng (rỗng = mọi mẫu cửa)
export function ItemFormApplies({ item, onChange }: ItemSectionProps) {
  // Giữ chuỗi đang gõ để dấu phẩy/khoảng trắng cuối không bị xóa giữa chừng
  const [raw, setRaw] = useState(item.appliesTo.codePrefixes.join(', '));
  return (
    <DrawerSection title="Phạm vi áp dụng" hint="Mã mẫu cửa NCC bắt đầu bằng các tiền tố này (không phân biệt hoa/thường), cách nhau bằng dấu phẩy. Để trống = áp cho mọi mẫu cửa.">
      <Input
        aria-label="Tiền tố mã mẫu cửa"
        value={raw}
        placeholder="VD: BR1, BR3, BR5"
        onChange={(e) => {
          setRaw(e.target.value);
          onChange({ appliesTo: { codePrefixes: parsePrefixes(e.target.value) } });
        }}
      />
    </DrawerSection>
  );
}
