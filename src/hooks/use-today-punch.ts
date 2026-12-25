'use client';

import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { MyAttendanceToday } from '@/types';
import { useCan } from './use-can';
import { useMyTodayAttendance } from './useMyTodayAttendance';

/** Trạng thái chấm công hôm nay, dùng chung cho card Tổng quan và thanh điều hướng dưới */
export function useTodayPunch(fallback?: MyAttendanceToday) {
  const queryClient = useQueryClient();
  const { can } = useCan();
  // Còn phiên đang dở thì ưu tiên hiển thị và check-out phiên đó (cùng nguồn với trang bảng công)
  const { openAttendance, hasCheckedInToday, isSuccess } = useMyTodayAttendance();
  const record = openAttendance ?? fallback;

  const isCheckedIn = Boolean(record?.checkIn);
  const isCheckedOut = Boolean(record?.checkOut);
  // Đang trong ca làm việc: đã check-in nhưng chưa check-out
  const isCurrentlyWorking = isCheckedIn && !isCheckedOut;
  // Tan ca cần attendance:checkout, vào ca (kể cả ca tiếp theo) cần attendance:checkin
  const canPunch = can(isCurrentlyWorking ? 'attendance:checkout' : 'attendance:checkin');

  const refreshAfterPunch = useCallback(() => {
    for (const key of ['my-today-attendance', 'dashboard-summary', 'attendances', 'dashboard-live-locations']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  }, [queryClient]);

  return { record, isCheckedIn, isCheckedOut, isCurrentlyWorking, canPunch, hasCheckedInToday, isSuccess, refreshAfterPunch };
}
