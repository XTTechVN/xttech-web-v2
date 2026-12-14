'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { getEmployees } from '@/actions';
import { SearchField, Select } from '@/components-remake';
import { useCan, useDepartmentOptions } from '@/hooks';
import { cn, includesSearchText } from '@/utils';
import { initials } from './format';

interface Props {
  value: string[];
  onChange: (ids: string[]) => void;
  /** Chỉ chọn được một người (sửa việc) */
  single: boolean;
  error?: string;
  hint?: string;
}

export function AssigneePicker({ value, onChange, single, error, hint }: Props) {
  const { can } = useCan();
  const [deptId, setDeptId] = useState('');
  const [staffSearch, setStaffSearch] = useState('');

  const employees = useQuery({
    queryKey: ['employees', 'task-assignees'],
    queryFn: () => getEmployees({ limit: 200 }),
    enabled: can('user:read'),
    staleTime: 5 * 60 * 1000,
  });
  const deptList = useDepartmentOptions(can('department:read'));

  const people = useMemo(() => {
    const kw = staffSearch.trim();
    return (employees.data?.items ?? []).filter(
      (e) =>
        (!deptId || e.positions?.some((p) => p.departmentId === Number(deptId))) &&
        (!kw || includesSearchText(e.fullName, kw) || includesSearchText(e.email, kw)),
    );
  }, [employees.data, deptId, staffSearch]);

  const pick = (id: string) => onChange(single ? [id] : value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const allPicked = people.length > 0 && people.every((p) => value.includes(p.id));
  const toggleAll = () => {
    const ids = people.map((p) => p.id);
    onChange(allPicked ? value.filter((x) => !ids.includes(x)) : [...new Set([...value, ...ids])]);
  };

  return (
    <fieldset data-guide="task.assignees" className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 flex w-full items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>Nhân sự nhận việc * ({value.length})</span>
        {!single && people.length > 0 && (
          <button type="button" onClick={toggleAll} className="min-h-11 cursor-pointer px-1 text-sm font-medium text-primary md:min-h-9">
            {allPicked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        )}
      </legend>
      <div className="flex flex-col gap-2">
        <SearchField value={staffSearch} onChange={setStaffSearch} label="Tìm nhân sự" placeholder="Tìm tên hoặc email" />
        <Select
          label="Phòng ban"
          value={deptId}
          options={deptList.map((d) => ({ value: String(d.id), label: d.name }))}
          onChange={setDeptId}
          placeholder="Tất cả phòng ban"
          clearLabel="Tất cả phòng ban"
        />
      </div>
      <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-block border border-slate-200/80 bg-white">
        {employees.isLoading && <li className="px-3 py-6 text-center text-sm text-slate-500">Đang tải nhân sự...</li>}
        {people.map((p) => {
          const on = value.includes(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => pick(p.id)}
                className={cn('flex min-h-14 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left active:bg-slate-50', on && 'bg-primary/5')}
              >
                <span
                  className={cn(
                    'flex size-9 flex-none items-center justify-center rounded-control text-xs font-semibold',
                    on ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {initials(p.fullName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{p.fullName}</span>
                  <span className="block truncate text-xs text-slate-500">{[p.positions?.[0]?.department?.name, p.email].filter(Boolean).join(' · ')}</span>
                </span>
                {on && <Check size={18} className="flex-none text-primary" />}
              </button>
            </li>
          );
        })}
        {!employees.isLoading && people.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Không tìm thấy nhân sự phù hợp</li>}
      </ul>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </fieldset>
  );
}
