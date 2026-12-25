'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores';
import { getAttendances } from '@/actions';
import { Attendance } from '@/types';
import { useLocalToday } from './use-local-today';

export function useMyTodayAttendance() {
  const user = useAuthStore((state) => state.user);
  // Không dùng useMemo([]): app native giữ JS state qua đêm -> ngày bị đóng băng ở hôm qua,
  // khiến ca hôm nay bị hiểu nhầm là "đã check-out" và Native Tracking bị dừng.
  const todayStr = useLocalToday();

  const { data, isLoading, isSuccess, refetch } = useQuery({
    queryKey: ['my-today-attendance', user?.id, todayStr],
    queryFn: () =>
      getAttendances({
        userId: user?.id,
        startDate: todayStr,
        endDate: todayStr,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        limit: 10,
      }),
    enabled: Boolean(user?.id),
    staleTime: 2000 * 60, // 2 phút coi là fresh
  });

  // Phiên đang dở (đã vào, chưa ra) quyết định nút chấm công: còn thì Check-out, hết thì Check-in.
  // Không tự coi ca là hết hạn theo giờ: backend vẫn giữ phiên mở và từ chối check_in.
  const openAttendance: Attendance | null =
    (data?.items ?? []).find(
      (item) =>
        item.workDate === todayStr &&
        item.status !== 'absent' &&
        item.status !== 'leave' &&
        item.status !== 'overtime' &&
        Boolean(item.checkIn) &&
        !item.checkOut,
    ) ?? null;

  // Đã có lượt vào ca nào hôm nay chưa (kể cả lượt đã tan ca)
  const hasCheckedInToday = (data?.items ?? []).some((item) => item.workDate === todayStr && Boolean(item.checkIn));

  return {
    hasCheckedInToday,
    openAttendance,
    isWorkingShift: Boolean(openAttendance),
    isLoading,
    isSuccess,
    refetch,
  };
}
