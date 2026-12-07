'use client';

import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components-remake';
import { currentMonth, shiftMonth } from '@/utils';

const ARROW =
  'flex size-10 cursor-pointer items-center justify-center text-slate-600 transition active:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 md:size-8 md:hover:bg-slate-50 md:disabled:hover:bg-transparent';

/** Thanh chọn tháng kiểu lịch: tên tháng chữ nhỏ bên trái; bên phải "Tháng này" (khi đang xem tháng khác) + cặp nút lùi/tiến. Không đi tới tháng tương lai */
export function MonthNav({ value, onChange, status }: { value: string; onChange: (month: string) => void; /** Nhãn cạnh tên tháng (ví dụ trạng thái chốt công) */ status?: ReactNode }) {
  const now = currentMonth();
  const isCurrent = value >= now;
  const [y, m] = value.split('-');

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <p aria-live="polite" className="text-base tabular-nums text-slate-800">
          Tháng {Number(m)}/{y}
        </p>
        {status}
      </div>
      <div className="flex flex-none items-center gap-2">
        {!isCurrent && (
          <Button variant="outline" className="h-10 px-3 text-[13px] md:h-8" onClick={() => onChange(now)}>
            Tháng này
          </Button>
        )}
        <div className="flex overflow-hidden rounded-control border border-slate-200 bg-white">
          <button type="button" aria-label="Tháng trước" title="Tháng trước" onClick={() => onChange(shiftMonth(value, -1))} className={ARROW}>
            <ChevronLeft size={16} />
          </button>
          <span className="w-px bg-slate-200" aria-hidden />
          <button
            type="button"
            aria-label="Tháng sau"
            title="Tháng sau"
            disabled={isCurrent}
            onClick={() => onChange(shiftMonth(value, 1))}
            className={ARROW}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
