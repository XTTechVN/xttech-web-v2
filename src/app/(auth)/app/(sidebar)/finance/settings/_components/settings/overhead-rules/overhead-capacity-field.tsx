'use client';

import React from 'react';
import { CurrencyInput } from '@/components';

export interface OverheadCapacityFieldProps {
  /** 0 = bỏ trống = tắt */
  value: number;
  /** Có nhóm TK đặt Cố định hay chưa; chưa có thì công suất không làm đổi số */
  hasFixedRule: boolean;
  disabled: boolean;
  onChange: (value: number) => void;
}

/** Công suất bình thường mỗi tháng (VAS 02) và các lưu ý trước khi bật */
export function OverheadCapacityField({ value, hasFixedRule, disabled, onChange }: OverheadCapacityFieldProps) {
  return (
    <div className="space-y-1">
      <CurrencyInput
        label="Công suất bình thường / tháng, theo giá trị 621 + 622 (VNĐ)"
        value={value || ''}
        onChange={onChange}
        placeholder="Bỏ trống = tắt"
        disabled={disabled}
        fullWidth
      />
      <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate-500">
        <li>Công suất đang đo bằng giá trị 621 + 622, không phải sản lượng. Cần kế toán trưởng xác nhận trước khi bật.</li>
        <li>
          Khi thực tế thấp hơn công suất bình thường, phần định phí chưa hấp thụ ghi Nợ 632. Vượt công suất thì không
          hoàn nhập.
        </li>
      </ul>
      {value > 0 && !hasFixedRule && (
        <p className="text-xs text-amber-700">
          Chưa có nhóm tài khoản nào đặt Cố định nên công suất bình thường chưa làm thay đổi số phân bổ.
        </p>
      )}
    </div>
  );
}
