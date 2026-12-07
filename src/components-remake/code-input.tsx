'use client';

import { useRef } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils';

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Nhãn cho trình đọc màn hình của cả nhóm ô */
  label: string;
  length?: number;
  disabled?: boolean;
  /** Che số (mã bí mật nhập lại nhiều lần) */
  masked?: boolean;
  /** Tô xanh khi mã đúng; đỏ và rung khi sai */
  status?: 'success' | 'error';
  autoFocus?: boolean;
  /** 'one-time-code' để trình duyệt tự điền OTP từ tin nhắn */
  autoComplete?: string;
}

/** Nhập mã số: mỗi chữ số một ô, nhập xong tự sang ô kế; hỗ trợ dán cả mã, Backspace lùi ô, mũi tên */
export function CodeInput({ value, onChange, label, length = 6, disabled, masked, status, autoFocus, autoComplete = 'off' }: Props) {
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
    <motion.div
      className="flex justify-between gap-2"
      role="group"
      aria-label={label}
      initial={false}
      animate={status === 'error' ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type={masked ? 'password' : 'text'}
          value={value[i] ?? ''}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? autoComplete : 'off'}
          aria-label={`Số thứ ${i + 1}`}
          aria-invalid={status === 'error' || undefined}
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
            'h-14 w-full min-w-0 rounded-control border bg-white text-center text-2xl font-semibold tabular-nums text-slate-900',
            'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-slate-50',
            'transition-colors duration-200',
            status === 'error' ? 'border-red-500 text-red-600' : status === 'success' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 disabled:bg-emerald-50' : 'border-slate-300',
          )}
        />
      ))}
    </motion.div>
  );
}
