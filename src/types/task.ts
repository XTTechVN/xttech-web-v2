import type { EvidenceMediaItem } from './cutting-plan';

export type StaffTaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type StaffTaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type StaffTaskCategory =
  | 'general'
  | 'warranty'
  | 'project_site'
  | 'warehouse_production'
  | 'administrative';

export type StaffTaskSourceType = 'manual' | 'warranty' | 'self_report';

export type StaffTaskDeadlineState =
  | 'overdue'
  | 'due_soon'
  | 'on_track'
  | 'completed_on_time'
  | 'completed_late'
  | 'cancelled';

export type StaffTaskScope = 'mine' | 'all';

export type StaffTaskSelfReportStatus = 'in_progress' | 'completed';

export interface StaffTask {
  id: number;
  code: string;
  title: string;
  description: string | null;
  category: StaffTaskCategory;
  priority: StaffTaskPriority;
  status: StaffTaskStatus;
  sourceType: StaffTaskSourceType;

  assigneeId: string;
  assigneeName: string | null;
  assigneeEmail: string | null;
  assigneeAvatar: string | null;

  assignedById: string | null;
  assignedByName: string | null;

  departmentId: number | null;
  departmentName: string | null;

  projectId: number | null;
  projectCode: string | null;
  projectName: string | null;
  projectAddress: string | null;

  warrantyVisitId: number | null;
  warrantyVisitCode: string | null;
  warrantyVisitStatus: 'scheduled' | 'in_progress' | 'done' | 'cancelled' | null;
  warrantyVisitKind: 'periodic' | 'claim' | null;
  warrantyScheduledDate: string | null;
  requesterName: string | null;
  requesterPhone: string | null;

  dueAt: string;
  /** false = việc tự báo cáo: không tính trễ hay quá hạn */
  hasDeadline: boolean;
  /** YYYY-MM-DD, chỉ có khi hasDeadline = false */
  workDate: string | null;
  startedAt: string | null;
  completedAt: string | null;

  isCompletedLate: boolean;
  lateMinutes: number;
  isOverdue: boolean;
  isDueSoon: boolean;
  deadlineState: StaffTaskDeadlineState;

  completionNote: string | null;
  completionMedia: EvidenceMediaItem[];
  managerNote: string | null;

  createdAt: string;
  updatedAt: string;

  _can?: {
    updateSelfReport?: boolean;
    deleteSelfReport?: boolean;
    reopen?: boolean;
  };
}

export interface StaffTaskSummary {
  totalCount: number;
  pendingCount: number;
  inProgressCount: number;
  openCount: number;
  dueSoonCount: number;
  overdueCount: number;
  completedOnTimeCount: number;
  completedLateCount: number;
  completedTodayCount: number;
  urgentReminderTasks: StaffTask[];
}

export interface StaffTaskCreatePayload {
  title: string;
  description?: string | null;
  category?: StaffTaskCategory;
  priority?: StaffTaskPriority;
  assigneeIds: string[];
  dueAt: string;
  projectId?: number | null;
  warrantyVisitId?: number | null;
  managerNote?: string | null;
}

export interface StaffTaskBatchCreateResponse {
  createdCount: number;
  items: StaffTask[];
}

export interface StaffTaskUpdatePayload {
  title?: string;
  description?: string | null;
  category?: StaffTaskCategory;
  priority?: StaffTaskPriority;
  assigneeId?: string;
  dueAt?: string;
  projectId?: number | null;
  managerNote?: string | null;
}

export interface StaffTaskSelfReportCreatePayload {
  title: string;
  description?: string | null;
  /** YYYY-MM-DD; trống = hôm nay */
  workDate?: string | null;
  status: StaffTaskSelfReportStatus;
  projectId?: number | null;
  completionMedia?: EvidenceMediaItem[] | null;
}

/** Chỉ trường được gửi mới được áp; completionMedia là danh sách thay toàn bộ */
export type StaffTaskSelfReportUpdatePayload = Partial<StaffTaskSelfReportCreatePayload>;

export interface StaffTaskCompletePayload {
  completionNote?: string | null;
  completionMedia?: EvidenceMediaItem[];
}

export interface StaffTaskBulkCompletePayload {
  taskIds: number[];
  completionNote?: string | null;
  completionMedia?: EvidenceMediaItem[];
}

export interface StaffTaskBulkCompleteResponse {
  completedCount: number;
  completedLateCount: number;
  items: StaffTask[];
}

export interface StaffTaskReopenPayload {
  reason?: string | null;
}

export interface StaffTaskQueryParams {
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  scope?: StaffTaskScope;
  status?: StaffTaskStatus;
  openOnly?: boolean;
  deadlineState?: StaffTaskDeadlineState;
  priority?: StaffTaskPriority;
  category?: StaffTaskCategory;
  sourceType?: StaffTaskSourceType;
  assigneeId?: string;
  departmentId?: number;
  projectId?: number;
  createdFrom?: string;
  createdTo?: string;
  dueFrom?: string;
  dueTo?: string;
}

// --- Thống kê công việc theo nhân viên trong tháng (tính theo hạn hoàn thành) ---

export interface StaffTaskMonthlyReportParams {
  /** YYYY-MM */
  month: string;
  departmentId?: number;
}

export interface StaffTaskReportMetrics {
  /** Không gồm việc đã hủy */
  totalCount: number;
  completedCount: number;
  completedOnTimeCount: number;
  completedLateCount: number;
  incompleteCount: number;
  notDueCount: number;
  overdueCount: number;
  cancelledCount: number;
  /** Không cộng vào tổng và tỷ lệ */
  selfReportCount: number;
  /** 0..100; null khi totalCount = 0 */
  onTimeRate: number | null;
  lateRate: number | null;
  incompleteRate: number | null;
}

export interface StaffTaskReportSummary extends StaffTaskReportMetrics {
  employeeCount: number;
}

export interface StaffTaskEmployeeReportRow extends StaffTaskReportMetrics {
  assigneeId: string;
  assigneeName: string | null;
  assigneeEmail: string | null;
  departmentName: string | null;
  isFormerEmployee: boolean;
}

export interface StaffTaskMonthlyReport {
  month: string;
  departmentId: number | null;
  generatedAt: string;
  summary: StaffTaskReportSummary;
  items: StaffTaskEmployeeReportRow[];
}

