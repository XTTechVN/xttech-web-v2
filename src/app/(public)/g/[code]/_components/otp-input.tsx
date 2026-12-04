'use client';

import { useRef } from 'react';
import { cn } from '@/utils';

interface Props {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
}

/** Nhập mã số: mỗi chữ số một ô; hỗ trợ dán cả mã, Backspace lùi ô, mũi tên, và tự điền từ tin nhắn OTP */
export function OtpInput({ value, onChange, length = 6, disabled }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const setAt = (i: number, digits: string) => {
    const chars = value.padEnd(length, ' ').split('');
    const clean = digits.replace(/\D/g, '');
    if (!clean) return;
    const take = clean.slice(0, length - i);
    take.split('').forEach((d, k) => (chars[i + k] = d));
    onChange(chars.join('').replace(/ /g, '').slice(0, length));
    focus(i + take.length);
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Mã xác thực 6 số">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={value[i] ?? ''}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Số thứ ${i + 1}`}
          maxLength={length}
          onChange={(e) => setAt(i, e.target.value)}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') {
              e.preventDefault();
              if (value[i]) onChange(value.slice(0, i) + value.slice(i + 1));
              else if (i > 0) {
                onChange(value.slice(0, i - 1) + value.slice(i));
                focus(i - 1);
              }
            } else if (e.key === 'ArrowLeft') focus(i - 1);
            else if (e.key === 'ArrowRight') focus(i + 1);
          }}
          className={cn(
            'h-12 w-full min-w-0 rounded-control border border-slate-300 bg-white text-center text-xl font-semibold tabular-nums text-slate-900',
            'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-slate-50',
          )}
        />
      ))}
    </div>
  );
}
