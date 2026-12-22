'use client';

import { cn } from '@/utils/cn';
import type { ProfilePriceSuggestion } from '@/types';
import { money, num } from '../../format';
import { diffPercent, digitsOnly, parsePricePerKg } from './price-utils';

interface Props {
  suggestion: ProfilePriceSuggestion;
  /** Có quyền cập nhật giá: hiện ô chọn và ô nhập */
  editable: boolean;
  checked: boolean;
  value: string;
  disabled: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}

// Một màu của hãng có giá nhập cao hơn giá danh mục
export function ProfilePriceCard({ suggestion: s, editable, checked, value, disabled, onToggle, onChange }: Props) {
  const parsed = parsePricePerKg(value);
  const diff = parsed != null ? diffPercent(s.oldPricePerKg, parsed) : null;
  const invalid = editable && checked && parsed == null;
  const inputId = `profile-price-${s.brandColorId}`;

  return (
    <section className={cn('rounded-xl border p-4', checked || !editable ? 'border-primary/20 bg-primary/5' : 'border-slate-200 bg-white')}>
      <div className="flex items-start gap-3">
        {editable && (
          <input
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={onToggle}
            aria-label={`Chọn ${s.brandName} ${s.colorName}`}
            className="mt-1 size-4 flex-none accent-primary"
          />
        )}
        <div className="min-w-0 flex-1">
          <h4 className="whitespace-normal break-words text-sm font-semibold text-slate-900">
            {s.brandName} · {s.colorName} <span className="font-mono text-xs font-normal text-slate-500">{s.colorCode}</span>
          </h4>
          <p className="mt-1 text-sm text-slate-600">
            Giá/kg hiện tại: <strong className="font-mono tabular-nums text-slate-900">{money(s.oldPricePerKg)}</strong>
            <span className="text-slate-400"> · </span>
            Giá nhập gợi ý: <strong className="font-mono tabular-nums text-primary">{money(s.suggestedPricePerKg)}</strong>
            <span className="text-slate-400"> · </span>
            Tổng {num(s.totalKg)} kg
          </p>

          {editable && (
            <div className="mt-3">
              <label htmlFor={inputId} className="text-xs font-medium text-slate-600">
                Giá/kg mới (đ, chưa VAT)
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <input
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  value={value}
                  disabled={disabled || !checked}
                  onChange={(e) => onChange(digitsOnly(e.target.value))}
                  aria-invalid={invalid}
                  className={cn(
                    'h-10 w-44 rounded-lg border bg-white px-3 text-right font-mono tabular-nums text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400',
                    invalid ? 'border-red-400' : 'border-slate-200',
                  )}
                />
                {parsed != null && (
                  <span className={cn('font-mono text-sm tabular-nums', diff != null && diff > 0 ? 'text-amber-700' : 'text-slate-600')}>
                    {diff == null ? 'Giá cũ bằng 0' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}% so với giá cũ`}
                  </span>
                )}
              </div>
              {invalid && <p className="mt-1 text-xs text-red-600">Nhập số nguyên từ 1 đến 10.000.000.</p>}
            </div>
          )}

          <ul className="mt-3 space-y-1 text-xs text-slate-600">
            {s.lines.map((l, i) => (
              <li key={`${l.profileCode}-${i}`} className="flex flex-wrap justify-between gap-x-3">
                <span className="font-mono">{l.profileCode}</span>
                <span className="font-mono tabular-nums">
                  {num(l.qty)} cây × {money(l.unitPrice)} = {money(l.pricePerKg)}/kg
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs text-slate-600">
            Ảnh hưởng: {num(s.impact.profileBarCount)} thanh profile
            {s.impact.draftQuotationCount != null && <>, {num(s.impact.draftQuotationCount)} báo giá nháp</>}.
          </p>
        </div>
      </div>
    </section>
  );
}
