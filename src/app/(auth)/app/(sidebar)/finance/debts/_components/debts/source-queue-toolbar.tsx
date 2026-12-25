import React from 'react';
import { FilterDrawer, SearchField, Select } from '@/components-remake';
import { DateRangeFields } from '@/components/finance/shared';
import { AR_AP_QUEUE_STATUS_OPTIONS, SOURCE_QUEUE_FILTER_GROUPS } from './debts.constants';

interface DateRange {
  fromDate: string;
  toDate: string;
}

interface SourceQueueToolbarProps {
  search: string;
  filters: Record<string, string>;
  statusFilter: string;
  dateRange: DateRange;
  onSearchChange: (value: string) => void;
  onFiltersChange: (value: Record<string, string>) => void;
  onStatusChange: (value: string) => void;
  onDateRangeChange: (value: DateRange) => void;
}

export function SourceQueueToolbar({
  search,
  filters,
  statusFilter,
  dateRange,
  onSearchChange,
  onFiltersChange,
  onStatusChange,
  onDateRangeChange,
}: SourceQueueToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <SearchField
        label="Tìm trong hàng chờ hạch toán"
        placeholder="Tìm mã phiếu nguồn, công trình, đối tác..."
        value={search}
        onChange={onSearchChange}
      />
      <FilterDrawer
        groups={SOURCE_QUEUE_FILTER_GROUPS}
        value={filters}
        onChange={onFiltersChange}
        extra={{
          node: (
            <>
              <Select
                side
                label="Trạng thái"
                value={statusFilter}
                options={AR_AP_QUEUE_STATUS_OPTIONS}
                onChange={onStatusChange}
              />
              <DateRangeFields
                fromDate={dateRange.fromDate}
                toDate={dateRange.toDate}
                onChange={onDateRangeChange}
                showPresets
              />
            </>
          ),
          count: (statusFilter !== 'pending' ? 1 : 0) + (dateRange.fromDate || dateRange.toDate ? 1 : 0),
          onReset: () => {
            onStatusChange('pending');
            onDateRangeChange({ fromDate: '', toDate: '' });
          },
        }}
      />
    </div>
  );
}
