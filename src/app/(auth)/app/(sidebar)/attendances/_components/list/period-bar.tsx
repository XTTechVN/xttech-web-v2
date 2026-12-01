'use client';

import { ArrowLeftRight } from 'lucide-react';
import { Chip, DateTimeField, MonthStepper } from '@/components-remake';
import { currentMonth, shiftMonth } from '@/utils';

export interface Period {
  mode: 'month' | 'range';
  /** YYYY-MM */
  month: string;
  from: string;
  to: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Mặc định xem mọi ngày (không giới hạn), như màn hình cũ */
export const defaultPeriod = (): Period => ({ mode: 'range', month: currentMonth(), from: '', to: '' });
export const isDefaultPeriod = (p: Period) => p.mode === 'range' && !p.from && !p.to;

/** Khoảng ngày [từ, đến] (YYYY-MM-DD) mà bộ chọn đang biểu diễn; rỗng nghĩa là không giới hạn */
export function periodRange(p: Period): { from: string; to: string } {
  if (p.mode === 'range') return { from: p.from, to: p.to };
  const [y, m] = p.month.split('-').map(Number);
  if (!y || !m) return { from: '', to: '' };
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}` };
}

const monthEnd = (y: number, m: number) => `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`;

// Chọn nhanh: Tất cả, Tháng này, Tháng trước, Năm nay
const PRESETS: { key: string; label: string; make: () => Period }[] = [
  { key: 'all', label: 'Tất cả', make: defaultPeriod },
  { key: 'this_month', label: 'Tháng này', make: () => ({ mode: 'month', month: currentMonth(), from: '', to: '' }) },
  { key: 'last_month', label: 'Tháng trước', make: () => ({ mode: 'month', month: shiftMonth(currentMonth(), -1), from: '', to: '' }) },
  {
    key: 'this_year',
    label: 'Năm nay',
    make: () => {
      const y = new Date().getFullYear();
      return { mode: 'range', month: currentMonth(), from: `${y}-01-01`, to: monthEnd(y, 12) };
    },
  },
];

const sameRange = (a: Period, b: Period) => {
  const x = periodRange(a);
  const y = periodRange(b);
  return x.from === y.from && x.to === y.to;
};

// Hàng chọn kỳ xem dưới thanh công cụ: theo tháng (có nút tháng trước/sau) hoặc khoảng từ ngày – đến ngày
export function PeriodBar({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const isMonth = value.mode === 'month';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Chip key={p.key} selected={sameRange(value, p.make())} onClick={() => onChange(p.make())}>
            {p.label}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label={isMonth ? 'Đang xem theo tháng. Bấm để chọn từ ngày đến ngày' : 'Đang xem từ ngày đến ngày. Bấm để chọn theo tháng'}
          title={isMonth ? 'Theo tháng · bấm để đổi sang từ – đến ngày' : 'Từ – đến ngày · bấm để đổi sang theo tháng'}
          onClick={() => onChange({ ...value, mode: isMonth ? 'range' : 'month' })}
          className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-control border border-slate-200 bg-white text-slate-600 transition active:scale-95 md:size-10 md:hover:bg-slate-50"
        >
          <ArrowLeftRight size={16} />
        </button>
        {isMonth ? (
          <MonthStepper value={value.month} onChange={(month) => onChange({ ...value, month })} />
        ) : (
          <>
            <span className="min-w-0 flex-1 text-sm text-slate-600 md:hidden">Từ ngày – đến ngày</span>
            <div className="grid w-full grid-cols-[repeat(2,minmax(0,1fr))] gap-2 md:flex md:w-auto md:items-center">
              <DateTimeField
                label="Từ ngày"
                hideLabel
                value={value.from}
                max={value.to || undefined}
                onChange={(from) => onChange({ ...value, from })}
                className="min-w-0 md:w-40"
              />
              <span className="hidden text-slate-400 md:inline">–</span>
              <DateTimeField
                label="Đến ngày"
                hideLabel
                value={value.to}
                min={value.from || undefined}
                onChange={(to) => onChange({ ...value, to })}
                className="min-w-0 md:w-40"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
