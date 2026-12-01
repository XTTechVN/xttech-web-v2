import type { Employee } from '@/types';
import queryClient from '@/utils/query';

export const refreshMembers = () => ['employees', 'users', 'department_members'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

export const membersKey = (departmentId: number) => ['department_members', departmentId] as const;

/** Chức vụ của nhân sự trong đúng phòng ban này */
export const inDept = (e: Employee, departmentId: number) => (e.positions ?? []).filter((p) => Number(p.departmentId) === departmentId);

/** "Phòng A · Chức vụ B" của chức vụ đang giữ; rỗng nếu chưa có chức vụ */
export const currentPlace = (e: Employee) => {
  const p = e.positions?.[0];
  return p ? [p.department?.name, p.name].filter(Boolean).join(' · ') : '';
};
