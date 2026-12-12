import { markNotificationRead } from '@/actions/notification';
import queryClient from '@/utils/query';

// Dùng chung cho chuông trên header và thông báo đẩy

const ROOT = ['notifications'] as const;

export const NOTIFICATION_KEYS = {
  all: ROOT,
  list: (userId: string) => [...ROOT, userId, 'list'] as const,
  unread: (userId: string) => [...ROOT, userId, 'unread'] as const,
};

/** Chỉ mở đường dẫn trong khu vực app; từ chối "//host", "http://..." và đường ngoài */
export const toAppPath = (url: unknown): string | null =>
  typeof url === 'string' && url.startsWith('/app/') && !url.includes('\\') ? url : null;

export const refreshNotifications = (): void => {
  void queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
};

/** Đánh dấu đã đọc, không chờ và không báo lỗi: điều hướng quan trọng hơn */
export const readNotification = (notificationId: number): void => {
  if (!Number.isInteger(notificationId) || notificationId <= 0) return;
  void markNotificationRead(notificationId)
    .catch(() => undefined)
    .then(refreshNotifications);
};
