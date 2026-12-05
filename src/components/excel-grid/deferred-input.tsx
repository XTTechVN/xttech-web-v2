'use client';

import React, { type InputHTMLAttributes } from 'react';

type DeferredInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'onKeyDown'
> & {
  value: string | number;
  onCommit: (raw: string) => void;
};

/** Ô nhập chỉ ghi dữ liệu khi rời ô hoặc bấm Enter, gõ phím không làm render lại bảng. */
export function DeferredInput({ value, onCommit, ...props }: DeferredInputProps) {
  return (
    <input
      {...props}
      key={String(value)}
      defaultValue={value}
      onBlur={(e) => {
        if (e.target.value !== String(value)) onCommit(e.target.value);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
      }}
    />
  );
}
