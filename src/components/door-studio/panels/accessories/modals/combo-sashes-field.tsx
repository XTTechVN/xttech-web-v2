'use client';

import React from 'react';
import { Input } from '@/components/input';

const MAX_SASHES_PER_SET = 12;

const HINTS: Record<string, string> = {
  canh: 'Để trống: mỗi cánh dùng 1 bộ.',
  huong_mo: 'Để trống: không tự điền số bộ.',
};

interface ComboSashesFieldProps {
  applyFor: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

/** "1 bộ dùng cho mấy cánh": để trống là chưa khai (gửi null) */
export const ComboSashesField: React.FC<ComboSashesFieldProps> = ({ applyFor, value, onChange }) => (
  <div>
    <Input
      label="1 bộ dùng cho mấy cánh"
      type="number"
      min={1}
      max={MAX_SASHES_PER_SET}
      inputMode="numeric"
      placeholder="Chưa khai"
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value;
        const next = Number(raw);
        if (raw === '') onChange(null);
        else if (Number.isInteger(next) && next >= 1 && next <= MAX_SASHES_PER_SET) onChange(next);
      }}
    />
    <p className="mt-1 text-[11px] text-slate-400">
      {HINTS[applyFor] ?? 'Dùng khi tính số bộ theo số cánh và cảnh báo thiếu phụ kiện.'}
    </p>
  </div>
);
