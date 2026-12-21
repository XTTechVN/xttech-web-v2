'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';
import { Input } from '@/components';
import { Select } from '@/components-remake';
import { PROFILE_PRICING_MODE_OPTIONS, PROFILE_PRICING_UNIT_SUFFIX_MAP } from '@/config';
import type { ProfilePricingMode } from '@/types';

interface Props {
  mode: ProfilePricingMode;
  onModeChange: (mode: ProfilePricingMode) => void;
  priceInput: UseFormRegisterReturn;
}

// Cách tính giá của thanh: theo giá/kg của màu, hoặc giá riêng theo cây / theo mét
export function ProfilePricingFields({ mode, onModeChange, priceInput }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Select
        side
        label="Cách tính giá"
        value={mode}
        options={PROFILE_PRICING_MODE_OPTIONS}
        onChange={(v) => onModeChange(v as ProfilePricingMode)}
      />
      {mode !== 'by_weight' && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Đơn giá cố định ({PROFILE_PRICING_UNIT_SUFFIX_MAP[mode]}) <span className="text-rose-500">*</span>
          </label>
          <Input type="number" min="0" step="1" inputMode="numeric" placeholder="VD: 450000" className="h-9 text-xs tabular-nums" {...priceInput} />
        </div>
      )}
    </div>
  );
}
