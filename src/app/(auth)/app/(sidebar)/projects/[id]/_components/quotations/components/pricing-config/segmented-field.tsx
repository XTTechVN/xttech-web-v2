'use client';

import React from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Dòng giải thích ngắn bên dưới, đổi theo lựa chọn đang chọn */
  hint?: string;
}

/** Nhóm lựa chọn 2-3 phương án hiện sẵn cạnh nhau (thay cho ô chọn thả xuống). */
export function SegmentedField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  hint,
}: SegmentedFieldProps<T>) {
  return (
    <div className="min-w-0">
      <span className="block text-xs font-medium text-slate-600 mb-1.5">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex w-full p-0.5 gap-0.5 rounded-control bg-slate-100 border border-slate-200/70"
      >
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`flex-1 min-w-0 h-8 px-2 rounded-[7px] text-xs whitespace-nowrap truncate transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                isActive
                  ? 'bg-white text-primary font-semibold shadow-2xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800 border border-transparent'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{hint}</p>}
    </div>
  );
}
