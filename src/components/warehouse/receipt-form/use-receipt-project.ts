import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProjects } from '@/actions';
import { useCan } from '@/hooks';
import type { Project } from '@/types';

const PAGE = 100;

// Ô chọn có tìm tại chỗ nên tải đủ mọi trang, tránh sót dự án cũ
const getAllProjects = async (): Promise<Project[]> => {
  const projects: Project[] = [];
  for (;;) {
    const { items, meta } = await getProjects({ limit: PAGE, offset: projects.length });
    projects.push(...items);
    if (!meta.next || items.length === 0) return projects;
  }
};

/** Dự án gắn với phiếu xuất; tên khách hàng đi theo dự án */
export function useReceiptProject(takesProject: boolean) {
  const { can } = useCan();
  const [value, setValue] = useState('');
  const visible = takesProject && can('project:read');
  const query = useQuery({ queryKey: ['projects', 'receipt-options'], queryFn: getAllProjects, enabled: visible });
  const project = visible ? query.data?.find((p) => String(p.id) === value) : undefined;

  return {
    visible,
    value,
    select: setValue,
    projectId: project?.id,
    party: project ? { projectName: project.name, customerName: project.customer?.name ?? '' } : undefined,
    loading: query.isLoading,
    options: (query.data ?? []).map((p) => ({
      value: String(p.id),
      label: p.name,
      hint: [p.code, p.customer?.name].filter(Boolean).join(' · '),
    })),
  };
}
