// Trợ lý XT, module Dự án: nhãn tương ứng gói `modules/projects` của backend (chỉ tra cứu)
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { PROJECT_STATUS_OPTIONS } from '../project';
import { toEnumMap } from './to-enum-map';

export const projectCapabilities = {
  find_projects: { running: 'Đang tìm dự án', suggestions: ['Dự án nào đang sản xuất?'] },
  get_project_progress: { running: 'Đang xem tiến độ dự án', suggestions: ['Một dự án đang đến đâu rồi?'] },
  draft_create_project: { running: 'Đang soạn thẻ tạo dự án', suggestions: ['Tạo dự án mới cho một khách'] },
  draft_change_project_status: { running: 'Đang soạn thẻ chuyển giai đoạn dự án', suggestions: [] },
  get_project_detail: { running: 'Đang xem hồ sơ dự án', suggestions: [] },
  get_project_history: { running: 'Đang xem nhật ký dự án', suggestions: [] },
  get_project_statistics: { running: 'Đang đếm dự án', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const projectDrafts = {
  'project.create': { title: 'Tạo dự án', confirmLabel: 'Tạo dự án', done: 'Đã tạo dự án.', linkLabel: 'Mở trang Dự án', listPath: '/app/projects' },
  'project.status_change': { title: 'Chuyển giai đoạn dự án', confirmLabel: 'Chuyển giai đoạn', done: 'Đã chuyển giai đoạn dự án.', linkLabel: 'Mở trang Dự án', listPath: '/app/projects' },
} satisfies AssistantDraftKindLabels;

export const projectTables = {
  project_profile: 'Hồ sơ dự án',
};

export const projectEnums = {
  projectStatus: toEnumMap(PROJECT_STATUS_OPTIONS),
};

export const projectFields = {
  projectStatus: 'Trạng thái',
  previousStatus: 'Trạng thái hiện tại',
  manager: 'Người phụ trách',
  projectStartDate: 'Ngày khởi công',
  projectExpectedDate: 'Ngày dự kiến xong',
  completedDate: 'Ngày hoàn thành',
  handoverDate: 'Ngày bàn giao',
  warrantyMonths: 'Bảo hành (tháng)',
  doorCount: 'Số cửa',
  floorCount: 'Số tầng',
  projectNote: 'Ghi chú',
};
