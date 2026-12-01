'use client';

import { Chip } from '@/components-remake';
import type { StaffTaskDeadlineState, StaffTaskSummary } from '@/types';

export type QuickKey = 'all' | 'open' | 'overdue' | 'due_soon' | 'completed_on_time' | 'completed_late';

const TABS: { key: QuickKey; label: string; count?: (s: StaffTaskSummary) => number }[] = [
  { key: 'all', label: 'Tất cả', count: (s) => s.totalCount },
  { key: 'open', label: 'Đang cần làm', count: (s) => s.openCount },
  { key: 'overdue', label: 'Quá hạn', count: (s) => s.overdueCount },
  { key: 'due_soon', label: 'Sắp hết hạn', count: (s) => s.dueSoonCount },
  { key: 'completed_on_time', label: 'Đúng hạn', count: (s) => s.completedOnTimeCount },
  { key: 'completed_late', label: 'Muộn', count: (s) => s.completedLateCount },
];

/** Tham số gửi API cho từng nhóm lọc nhanh */
export function quickParams(key: QuickKey): { openOnly?: boolean; deadlineState?: StaffTaskDeadlineState } {
  if (key === 'all') return {};
  if (key === 'open') return { openOnly: true };
  return { deadlineState: key };
}

interface Props {
  value: QuickKey;
  summary?: StaffTaskSummary;
  onChange: (key: QuickKey) => void;
}

// Lọc nhanh theo tình trạng hạn, mỗi nhóm kèm số việc
export function QuickFilters({ value, summary, onChange }: Props) {
  return (
    <div role="group" aria-label="Lọc nhanh theo tình trạng hạn" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
      {TABS.map((t) => {
        const n = summary && t.count ? t.count(summary) : null;
        return (
          <Chip key={t.key} selected={value === t.key} onClick={() => onChange(t.key)} className="flex-none whitespace-nowrap tabular-nums">
            {n === null ? t.label : `${t.label} (${n})`}
          </Chip>
        );
      })}
    </div>
  );
}
