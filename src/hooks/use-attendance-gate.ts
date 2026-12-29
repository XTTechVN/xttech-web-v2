'use client';

import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient, type QueryState } from '@tanstack/react-query';
import { getAttendanceGate } from '@/actions';
import type { AttendanceGateState } from '@/types';
import { useCan } from './use-can';

export const ATTENDANCE_GATE_KEY = 'attendance-gate';

const MINUTE = 60_000;

/** Trạng thái đang giữ có thể đã cũ chưa: qua mốc giờ máy chủ báo, đang hiện form, hoặc đã lâu */
function isStale(state: QueryState<AttendanceGateState>): boolean {
  const now = Date.now();
  if (state.status === 'error') return now - state.errorUpdatedAt > MINUTE;
  const gate = state.data;
  if (!gate) return false;
  const age = now - state.dataUpdatedAt;
  return (
    age > 30 * MINUTE || (gate.action !== 'none' && age > MINUTE / 2) || (!!gate.nextCheckAt && now >= Date.parse(gate.nextCheckAt))
  );
}

/**
 * Hôm nay có phải chấm công ngay không. Mọi điều kiện do máy chủ xét.
 * Chưa từng hỏi được máy chủ thì `gate` là null: không chặn người dùng vì lỗi hệ thống.
 */
export function useAttendanceGate() {
  const { can, me } = useCan();
  const userId = me?.user.id;
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => [ATTENDANCE_GATE_KEY, userId], [userId]);
  const enabled = !!userId && can('attendance:checkin');
  const query = useQuery({
    queryKey,
    queryFn: getAttendanceGate,
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  /** Hỏi lại máy chủ nếu trạng thái có thể đã đổi; gọi khi chuyển trang, quay lại app, mở form chấm công */
  const recheck = useCallback(() => {
    const state = queryClient.getQueryState<AttendanceGateState>(queryKey);
    if (state && state.fetchStatus === 'idle' && isStale(state)) void queryClient.refetchQueries({ queryKey, exact: true });
  }, [queryClient, queryKey]);

  // Hỏi lại bị lỗi (thường là mất mạng): giữ kết quả trước tới mốc đổi trạng thái, quá mốc thì coi như không biết
  const data = query.data ?? null;
  const expired = query.isError && (!data?.nextCheckAt || query.errorUpdatedAt >= Date.parse(data.nextCheckAt));
  // Đã biết kết quả: không thuộc diện chấm công, hoặc máy chủ đã trả lời (kể cả lỗi) và không đang hỏi lại
  const isSettled = !enabled || (!query.isPending && !query.isFetching);
  return { gate: expired ? null : data, recheck, isSettled };
}
