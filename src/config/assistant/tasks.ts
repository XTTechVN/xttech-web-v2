// Trợ lý XT, module Công việc được giao: nhãn tương ứng gói `modules/tasks` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { TASK_CATEGORY_MAP, TASK_PRIORITY_MAP } from '../task';

export const taskCapabilities = {
  get_my_tasks: { running: 'Đang xem công việc của bạn', suggestions: ['Việc tôi đang được giao'] },
  draft_staff_task: { running: 'Đang soạn việc cần giao', suggestions: ['Giao việc cho nhân viên'] },
  get_team_tasks: { running: 'Đang xem công việc của đội', suggestions: ['Việc nào của đội đang quá hạn?'] },
  get_task_month_report: { running: 'Đang thống kê công việc', suggestions: ['Thống kê công việc tháng này'] },
  draft_start_task: { running: 'Đang chuẩn bị thẻ bắt đầu việc', suggestions: [] },
  draft_update_task: { running: 'Đang soạn thẻ sửa việc', suggestions: [] },
  draft_complete_task: { running: 'Đang chuẩn bị thẻ hoàn thành việc', suggestions: ['Báo xong một việc của tôi'] },
} satisfies AssistantCapabilityLabels;

export const taskDrafts = {
  'staff_task.create': { title: 'Giao việc', confirmLabel: 'Giao việc', done: 'Đã giao việc.', linkLabel: 'Mở trang Công việc', listPath: '/app/tasks' },
  'staff_task.start': { title: 'Bắt đầu công việc', confirmLabel: 'Bắt đầu', done: 'Đã chuyển việc sang đang làm.', linkLabel: 'Mở trang Công việc', listPath: '/app/tasks' },
  'staff_task.update': { title: 'Sửa công việc', confirmLabel: 'Lưu thay đổi', done: 'Đã cập nhật công việc.', linkLabel: 'Mở trang Công việc', listPath: '/app/tasks' },
  'staff_task.complete': { title: 'Báo hoàn thành công việc', confirmLabel: 'Xác nhận hoàn thành', done: 'Đã báo hoàn thành.', linkLabel: 'Mở trang Công việc', listPath: '/app/tasks' },
} satisfies AssistantDraftKindLabels;

export const taskEnums = {
  taskPriority: Object.fromEntries(Object.entries(TASK_PRIORITY_MAP).map(([key, item]) => [key, item.label])),
  taskCategory: TASK_CATEGORY_MAP,
};

export const taskFields = {
  title: 'Tiêu đề',
  assignees: 'Người nhận',
  dueAt: 'Hạn hoàn thành',
  priority: 'Ưu tiên',
  category: 'Loại việc',
  description: 'Mô tả',
  managerNote: 'Ghi chú',
  taskCode: 'Mã việc',
  completionNote: 'Ghi chú hoàn thành',
};
