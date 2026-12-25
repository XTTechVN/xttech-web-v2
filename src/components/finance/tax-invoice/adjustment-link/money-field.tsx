'use client';

import React, { useState } from 'react';
import { CurrencyInput, Input } from '@/components';
import { onlyDigits } from '@/utils/currency';

interface MoneyFieldProps {
  label?: string;
  value: number;
  onChange: (value: number) => void;
  /** Cho nhập số âm (hóa đơn điều chỉnh giảm) */
  signed?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

function SignedInput({ value, onChange, ...props }: Omit<MoneyFieldProps, 'signed'>) {
  // Giữ dấu trừ khi người dùng mới gõ "-" và chưa gõ số
  const [negative, setNegative] = useState(false);
  const text = value ? value.toLocaleString('vi-VN') : negative ? '-' : '';
  return (
    <Input
      {...props}
      type="text"
      fullWidth
      placeholder="0"
      value={text}
      onChange={(e) => {
        const isNegative = e.target.value.includes('-');
        const digits = onlyDigits(e.target.value);
        setNegative(isNegative);
        onChange(digits && Number(digits) !== 0 ? (isNegative ? -Number(digits) : Number(digits)) : 0);
      }}
    />
  );
}

export function MoneyField({ signed = false, ...props }: MoneyFieldProps) {
  return signed ? <SignedInput {...props} /> : <CurrencyInput fullWidth {...props} />;
}
