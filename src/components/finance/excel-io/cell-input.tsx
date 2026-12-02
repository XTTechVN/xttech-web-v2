'use client';

import { cn } from '@/utils/cn';

const BASE =
  'h-8 w-full rounded-control border border-slate-200 bg-white px-2 text-xs text-slate-800 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 disabled:bg-slate-50';
const INVALID = 'border-red-400 bg-red-50/40';

interface TextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  list?: string;
  placeholder?: string;
  invalid?: boolean;
  mono?: boolean;
}

/** Ô nhập chữ trong bảng sửa trực tiếp; `invalid` tô viền đỏ khi dòng có lỗi ở trường này */
export function CellText({ label, value, onChange, className, list, placeholder, invalid, mono }: TextProps) {
  return (
    <input
      type="text"
      aria-label={label}
      list={list}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(BASE, mono && 'font-mono', invalid && INVALID, className)}
    />
  );
}

interface NumberProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
  className?: string;
}

/** Số nguyên đồng, căn phải */
export function CellNumber({ label, value, onChange, invalid, className }: NumberProps) {
  return (
    <input
      type="number"
      inputMode="numeric"
      step={1}
      aria-label={label}
      placeholder="0"
      value={Number.isFinite(value) && value !== 0 ? value : ''}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Math.round(Number(e.target.value)))}
      className={cn(BASE, 'text-right font-mono tabular-nums', invalid && INVALID, className)}
    />
  );
}

interface DateProps {
  label: string;
  /** YYYY-MM-DD hoặc null khi ô sai định dạng */
  value: string | null;
  onChange: (value: string | null) => void;
  invalid?: boolean;
}

export function CellDate({ label, value, onChange, invalid }: DateProps) {
  return (
    <input
      type="date"
      aria-label={label}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
      className={cn(BASE, 'min-w-32', invalid && INVALID)}
    />
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  invalid?: boolean;
  className?: string;
}

export function CellSelect<T extends string>({ label, value, options, onChange, invalid, className }: SelectProps<T>) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className={cn(BASE, 'pr-1', invalid && INVALID, className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function CellCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="size-4 accent-primary"
    />
  );
}

/** Trường `field` của dòng có lỗi nghiêm trọng do server gắn vào `issues[].field` */
export function hasFieldError(issues: Array<{ field: string | null; severity: string }>, field: string): boolean {
  return issues.some((i) => i.field === field && i.severity === 'error');
}
