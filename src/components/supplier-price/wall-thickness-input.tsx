'use client';

import { Input } from '@/components';
import { parseWallThickness, WALL_THICKNESS_MAX_MM, WALL_THICKNESS_MIN_MM } from '@/utils/supplier-price';

interface Props {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Gợi ý dưới ô (vd: để trống thì giữ giá trị đang lưu) */
  hint?: string;
}

// Ô "Độ dày tường (mm)" cho bảng giá tra theo độ dày tường: số nguyên 1..1000, rỗng = chưa nhập
export function WallThicknessInput({ value, onChange, hint }: Props) {
  return (
    <div className="flex flex-col gap-1">
      <Input
        label="Độ dày tường (mm)"
        inputMode="numeric"
        className="text-right tabular-nums"
        value={value ?? ''}
        placeholder={`${WALL_THICKNESS_MIN_MM}–${WALL_THICKNESS_MAX_MM}`}
        onChange={(e) => onChange(parseWallThickness(e.target.value))}
      />
      <p className="text-xs text-slate-500">{hint ?? 'Bảng giá tính theo độ dày tường: để trống thì chưa ra được tổng giá.'}</p>
    </div>
  );
}
