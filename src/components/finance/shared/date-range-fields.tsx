'use client';

import { Button, DateTimeField } from '@/components-remake';
import { cn } from '@/utils/cn';
import { DATE_RANGE_PRESETS } from './date-range-fields.constants';

interface DateRangeFieldsProps {
  /** YYYY-MM-DD; rỗng hoặc undefined khi chưa chọn */
  fromDate?: string;
  toDate?: string;
  /** Luôn trả đủ hai đầu; chuỗi rỗng khi bỏ trống hoặc đang gõ dở */
  onChange: (range: { fromDate: string; toDate: string }) => void;
  fromLabel?: string;
  toLabel?: string;
  disabled?: boolean;
  className?: string;
  /** Thêm hàng nút chọn nhanh kỳ (Tháng này, Tháng trước, Năm nay) phía trên hai ô */
  showPresets?: boolean;
}

/** Cặp ô "Từ ngày / Đến ngày" dùng cho bộ lọc (`FilterDrawer extra`) và đầu sổ sách */
export function DateRangeFields({
  fromDate,
  toDate,
  onChange,
  fromLabel = 'Từ ngày',
  toLabel = 'Đến ngày',
  disabled,
  className,
  showPresets,
}: DateRangeFieldsProps) {
  const fields = (
    <div className={cn('grid grid-cols-2 gap-3', className)}>
      <DateTimeField
        label={fromLabel}
        value={fromDate ?? ''}
        disabled={disabled}
        onChange={(value) => onChange({ fromDate: value, toDate: toDate ?? '' })}
      />
      <DateTimeField
        label={toLabel}
        value={toDate ?? ''}
        disabled={disabled}
        onChange={(value) => onChange({ fromDate: fromDate ?? '', toDate: value })}
      />
    </div>
  );
  if (!showPresets) return fields;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        {DATE_RANGE_PRESETS.map((preset) => (
          <Button
            key={preset.label}
            variant="outline"
            disabled={disabled}
            className="px-2"
            onClick={() => onChange(preset.getRange())}
          >
            {preset.label}
          </Button>
        ))}
      </div>
      {fields}
    </div>
  );
}
