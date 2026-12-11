import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDocumentShareDepartments, getDocumentShareUsers } from '@/actions';
import type { SelectOption } from '@/components-remake';
import type { DocumentShareUser } from '@/types';

export interface PickOption extends SelectOption {
  sub?: string;
}

interface ShareOptionsConfig {
  /** Văn bản cơ chế: người duyệt phải có quyền `document:approve`; văn bản thường chọn được mọi nhân sự */
  ruleApprovers?: boolean;
  /** Tải danh sách phòng ban (mặc định có) */
  departments?: boolean;
}

// Danh sách người nhận / người duyệt / phòng ban cho tài liệu.
export function useShareOptions(enabled: boolean, excludeUserId?: string, { ruleApprovers = false, departments = true }: ShareOptionsConfig = {}) {
  const people = useQuery({ queryKey: ['rule-opt', 'employees'], queryFn: () => getDocumentShareUsers(), enabled });
  const approvers = useQuery({
    queryKey: ['rule-opt', 'approvers'],
    queryFn: () => getDocumentShareUsers({ approverOnly: true }),
    enabled: enabled && ruleApprovers,
  });
  const depts = useQuery({ queryKey: ['rule-opt', 'departments'], queryFn: () => getDocumentShareDepartments(), enabled: enabled && departments });

  return useMemo(() => {
    const toUser = (e: DocumentShareUser): PickOption => ({
      value: e.id,
      label: e.fullName || 'Nhân sự',
      sub: e.email ?? undefined,
    });
    const others = (items?: DocumentShareUser[]) => (items ?? []).filter((e) => e.id && e.id !== excludeUserId);
    return {
      employees: others(people.data).map(toUser),
      approvers: others(ruleApprovers ? approvers.data : people.data).map(toUser),
      departments: (depts.data ?? []).map((d): PickOption => ({ value: String(d.id), label: d.name, sub: d.code ?? undefined })),
    };
  }, [people.data, approvers.data, depts.data, excludeUserId, ruleApprovers]);
}
