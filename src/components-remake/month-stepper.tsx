'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import { shiftMonth } from '@/utils/month';
import { DateTimeField } from './date-time-field';
import { IconAction } from './drawer-parts';

interface Props {
  /** YYYY-MM */
  value: string;
  /** Chỉ gọi với giá trị đầy đủ; đang gõ dở hoặc xóa trống thì giữ tháng cũ */
  onChange: (month: string) => void;
  className?: string;
}

/** Bộ chọn tháng: nút tháng trước / sau kèm ô gõ hoặc chọn tháng */
export function MonthStepper({ value, onChange, className }: Props) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-1 md:flex-none', className)}>
      <IconAction label="Tháng trước" onClick={() => onChange(shiftMonth(value, -1))}>
        <ChevronLeft size={18} />
      </IconAction>
      <DateTimeField
        label="Tháng xem"
        hideLabel
        mode="month"
        value={value}
        onChange={(month) => month && onChange(month)}
        className="min-w-0 flex-1 md:w-40 md:flex-none"
      />
      <IconAction label="Tháng sau" onClick={() => onChange(shiftMonth(value, 1))}>
        <ChevronRight size={18} />
      </IconAction>
    </div>
  );
}
