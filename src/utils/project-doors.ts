// Vị trí cửa của một dự án: nhận diện trang dự án và làm mới dữ liệu sau khi cửa thay đổi
import queryClient from '@/utils/query';

const PROJECT_PATH = /^\/app\/projects\/(\d+)(?:\/|$)/;

/** Mã dự án của trang đang mở; không phải trang một dự án thì `undefined` */
export function projectIdFromPath(pathname: string): number | undefined {
  const match = PROJECT_PATH.exec(pathname);
  return match ? Number(match[1]) : undefined;
}

const PER_PROJECT_KEYS = [
  'project_positions', 'project_floors', 'project', 'project_overview', 'project_quotation_active',
  'project_quotation_sheet', 'project_quotations', 'progress_matrix', 'design_options', 'position_bom_status',
];

export function invalidateProjectDoorData(projectId: number) {
  PER_PROJECT_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key, projectId] }));
  void queryClient.invalidateQueries({ queryKey: ['projects'] });
}
