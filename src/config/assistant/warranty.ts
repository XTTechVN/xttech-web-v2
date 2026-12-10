// Trợ lý XT, module Bảo hành: nhãn tương ứng gói `modules/warranty` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';

export const warrantyCapabilities = {
  get_warranty_visits: { running: 'Đang xem lượt bảo hành', suggestions: ['Lượt bảo hành nào đang quá hạn?'] },
  draft_create_warranty_visit: { running: 'Đang soạn thẻ tạo lượt bảo hành', suggestions: [] },
  draft_start_warranty_visit: { running: 'Đang soạn thẻ bắt đầu bảo hành', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const warrantyDrafts = {
  'warranty.create': { title: 'Tạo lượt bảo hành', confirmLabel: 'Tạo lượt', done: 'Đã tạo lượt bảo hành.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
  'warranty.start': { title: 'Bắt đầu bảo hành', confirmLabel: 'Bắt đầu', done: 'Đã bắt đầu lượt bảo hành.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
} satisfies AssistantDraftKindLabels;

export const warrantyEnums = {
  warrantyScope: { in_warranty: 'Trong hạn bảo hành', out_of_warranty: 'Ngoài hạn bảo hành', not_started: 'Chưa kích hoạt bảo hành' },
};

export const warrantyFields = {
  visitCode: 'Lượt bảo hành',
  doors: 'Bộ cửa',
  scheduledDate: 'Ngày hẹn',
  warrantyContent: 'Nội dung',
  description: 'Mô tả',
  assignee: 'Người phụ trách',
  warrantyScope: 'Phạm vi',
};
