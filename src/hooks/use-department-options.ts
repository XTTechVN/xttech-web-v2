import { useQuery } from '@tanstack/react-query';
import { getDepartments } from '@/actions';
import type { Department } from '@/types';

const NO_DEPARTMENTS: Department[] = [];

const toList = (data: Department[] | { items?: Department[] }): Department[] =>
  Array.isArray(data) ? data : (data.items ?? NO_DEPARTMENTS);

/** Danh sách phòng ban cho ô chọn / bộ lọc; `enabled` truyền theo quyền `department:read` */
export function useDepartmentOptions(enabled: boolean): Department[] {
  const { data } = useQuery({
    queryKey: ['departments', 'task-filter'],
    queryFn: () => getDepartments({ limit: 100 }),
    select: toList,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
  return data ?? NO_DEPARTMENTS;
}
