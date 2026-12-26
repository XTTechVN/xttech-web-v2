export type NotificationEventCode =
  | 'task.assigned'
  | 'task.completed'
  | 'voucher.awaiting_post'
  | 'voucher.awaiting_cashier'
  | 'voucher.awaiting_non_invoice'
  | 'voucher.posted'
  | 'voucher.approved'
  | 'voucher.voided'
  | 'warehouse_receipt.awaiting_approval'
  | 'warehouse_receipt.approved'
  | 'warehouse_receipt.cancelled'
  | 'leave_request.created'
  | 'leave_request.reviewed'
  | 'attendance_request.created'
  | 'attendance_request.reviewed'
  | 'attendance.shift_upcoming'
  | 'attendance.checkin_missed'
  | 'suggestion.created'
  | 'suggestion.reviewed';

/** Một dòng trong chuông thông báo (đặt tên AppNotification để không trùng Notification của trình duyệt) */
export interface AppNotification {
  id: number;
  eventCode: NotificationEventCode;
  title: string;
  body: string;
  /** Đường dẫn trong app, vd /app/tasks?id=12 */
  url: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationList {
  data: AppNotification[];
  meta: { unreadCount: number; hasMore: boolean };
}

export interface NotificationUnreadCount {
  unreadCount: number;
}

export interface NotificationQueryParams {
  limit?: number;
  beforeId?: number;
}

/** `data` của thông báo đẩy công việc (mọi giá trị đều là chuỗi) */
export interface NotificationPushData {
  type: 'event';
  url: string;
  notificationId: string;
}
