'use client';

import { DateTimeField } from '@/components-remake';

interface Props {
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
}

const DATE_RANGE_GROUPS = [
  { title: 'Ngày giao việc', fromKey: 'createdFrom', toKey: 'createdTo' },
  { title: 'Ngày deadline', fromKey: 'dueFrom', toKey: 'dueTo' },
] as const;

export function TaskDateRangeFilters({ value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {DATE_RANGE_GROUPS.map((group) => (
        <div key={group.title} className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-600">{group.title}</span>
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2">
            <DateTimeField
              mode="date"
              label="Từ ngày"
              value={value[group.fromKey] ?? ''}
              max={value[group.toKey] || undefined}
              onChange={(v) => onChange({ ...value, [group.fromKey]: v })}
              className="min-w-0"
            />
            <DateTimeField
              mode="date"
              label="Đến ngày"
              value={value[group.toKey] ?? ''}
              min={value[group.fromKey] || undefined}
              onChange={(v) => onChange({ ...value, [group.toKey]: v })}
              className="min-w-0"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
