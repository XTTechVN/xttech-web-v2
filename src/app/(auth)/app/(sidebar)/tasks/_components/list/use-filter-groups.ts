import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDepartments, getEmployees } from '@/actions';
import { TASK_CATEGORY_OPTIONS, TASK_DEADLINE_STATE_OPTIONS, TASK_PRIORITY_OPTIONS, TASK_SOURCE_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '@/config';
import type { FilterGroup } from '@/components-remake';
import { useCan } from '@/hooks';
import type { Department } from '@/types';

const STALE = 5 * 60 * 1000;

const BASE_GROUPS: FilterGroup[] = [
  { key: 'status', label: 'Trạng thái', options: TASK_STATUS_OPTIONS },
  { key: 'deadline', label: 'Tình trạng hạn', options: TASK_DEADLINE_STATE_OPTIONS },
  { key: 'priority', label: 'Mức ưu tiên', options: TASK_PRIORITY_OPTIONS },
  { key: 'category', label: 'Phân loại', options: TASK_CATEGORY_OPTIONS },
  { key: 'sourceType', label: 'Nguồn việc', options: TASK_SOURCE_TYPE_OPTIONS },
];

// Nhóm lọc của danh sách công việc; lọc theo phòng ban / nhân sự chỉ có ở chế độ quản lý
export function useTaskFilterGroups(showUser: boolean): FilterGroup[] {
  const { can } = useCan();
  const employees = useQuery({
    queryKey: ['employees', 'task-assignees'],
    queryFn: () => getEmployees({ limit: 200 }),
    enabled: showUser && can('user:read'),
    staleTime: STALE,
  });
  const departments = useQuery({
    queryKey: ['departments', 'task-filter'],
    queryFn: () => getDepartments({ limit: 100 }),
    enabled: showUser && can('department:read'),
    staleTime: STALE,
  });
  const deptList = useMemo<Department[]>(
    () => (Array.isArray(departments.data) ? departments.data : (departments.data?.items ?? [])),
    [departments.data],
  );

  return useMemo<FilterGroup[]>(
    () =>
      showUser
        ? [
            ...BASE_GROUPS,
            ...(can('department:read')
              ? [{ key: 'department', label: 'Phòng ban', options: deptList.map((d) => ({ value: String(d.id), label: d.name })) }]
              : []),
            ...(can('user:read')
              ? [{ key: 'assignee', label: 'Nhân sự', options: (employees.data?.items ?? []).map((e) => ({ value: e.id, label: e.fullName })) }]
              : []),
          ]
        : BASE_GROUPS,
    [showUser, can, deptList, employees.data],
  );
}
