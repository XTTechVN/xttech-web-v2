import api from '@/utils/api';
import type { NotificationList, NotificationQueryParams, NotificationUnreadCount } from '@/types';

const BASE = '/api/v1/notifications';

/** Mới nhất trước; `beforeId` lấy các dòng cũ hơn */
export const getNotifications = async (params?: NotificationQueryParams): Promise<NotificationList> =>
  (await api.get<NotificationList>(BASE, { params })).data;

export const getUnreadNotificationCount = async (): Promise<number> =>
  (await api.get<NotificationUnreadCount>(`${BASE}/unread-count`)).data.unreadCount;

export const markNotificationRead = async (notificationId: number): Promise<void> => {
  await api.post(`${BASE}/${notificationId}/read`);
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await api.post(`${BASE}/read-all`);
};
