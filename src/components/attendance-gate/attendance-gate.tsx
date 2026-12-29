'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import AutoTimekeepingModal from '@/components/auto-timekeeping-modal/auto-timekeeping-modal';
import { ATTENDANCE_GATE_KEY, useAttendanceGate, useCan } from '@/hooks';
import { getLocalDateString } from '@/hooks/use-local-today';
import { useAttendanceGateStore } from '@/stores/useAttendanceGateStore';
import type { AttendanceGateShift } from '@/types';
import { closeHistoryLayers } from '@/utils/history-layer';
import { flushPendingPunchFailure } from '@/utils/pending-punch-failure';
import { ShiftExplanationDrawer } from './shift-explanation-drawer';

/** Thông báo nhắc vào ca mở app kèm tham số này: hiện form dù trước đó đã đóng */
const PUNCH_PARAM = 'punch';

const shiftKey = (shift: AttendanceGateShift | null) => `${getLocalDateString()}-${shift?.id ?? 0}`;

/**
 * Mount một lần ở layout, trong `<Suspense>`. Phòng ban bắt buộc chấm công thì tới giờ vào ca hiện form chấm công;
 * chấm xong mà còn ca trước thiếu công thì hiện form giải trình.
 * Chỉ hỏi lại máy chủ khi chuyển trang hoặc quay lại app, nên không cắt ngang lúc đang nhập liệu.
 */
export function AttendanceGate() {
  const pathname = usePathname();
  const punch = useSearchParams().get(PUNCH_PARAM);
  const queryClient = useQueryClient();
  const userId = useCan().me?.user.id;
  const { gate, recheck, isSettled } = useAttendanceGate();
  const manualOpen = useAttendanceGateStore((s) => s.manualOpen);
  const businessGateOpen = useAttendanceGateStore((s) => s.businessGateOpen);
  const setAttendance = useAttendanceGateStore((s) => s.setAttendance);

  const [busy, setBusy] = useState(false);
  /** Ca đã đóng form sớm (trước giờ phải chấm) */
  const [dismissed, setDismissed] = useState<string | null>(null);
  /** Ca đã báo không chấm được: cho vào app kể cả khi báo cáo chưa gửi được */
  const [released, setReleased] = useState<string | null>(null);
  const [explained, setExplained] = useState(false);

  const refetchGate = useCallback(() => queryClient.invalidateQueries({ queryKey: [ATTENDANCE_GATE_KEY] }), [queryClient]);

  const resume = useCallback(() => {
    if (document.visibilityState !== 'visible' || !userId) return;
    void flushPendingPunchFailure(userId).then((sent) => (sent ? refetchGate() : recheck()));
  }, [userId, recheck, refetchGate]);

  useEffect(() => {
    resume();
  }, [pathname, resume]);

  useEffect(() => {
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('online', resume);
    return () => {
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', resume);
    };
  }, [resume]);

  useEffect(() => {
    if (punch === null) return;
    // Trễ một nhịp: lúc mới tải trang, Next chưa kịp theo dõi history
    const timer = setTimeout(() => {
      setDismissed(null);
      closeHistoryLayers(PUNCH_PARAM);
      void refetchGate();
    }, 0);
    return () => clearTimeout(timer);
  }, [punch, refetchGate]);

  const key = shiftKey(gate?.shift ?? null);
  const wanted = !!gate && gate.action !== 'none' && released !== key && (gate.blocking || dismissed !== key);
  const open = !manualOpen && !businessGateOpen && (busy || wanted);
  const explanationWanted = !explained && gate?.action === 'none' && gate.missingCount > 0;
  const status = !userId || !isSettled ? 'pending' : busy || wanted || explanationWanted ? 'open' : 'clear';

  useEffect(() => {
    setAttendance(status);
  }, [status, setAttendance]);
  useEffect(() => () => setAttendance('pending'), [setAttendance]);

  return (
    <>
      <AutoTimekeepingModal
        open={open}
        onClose={() => setDismissed(key)}
        gated={{
          blocking: wanted && !!gate?.blocking,
          onBusyChange: setBusy,
          onReleased: (shift) => {
            setReleased(shiftKey(shift));
            void refetchGate();
          },
        }}
      />
      <ShiftExplanationDrawer
        isOpen={!open && !manualOpen && !businessGateOpen && explanationWanted}
        onSkip={() => setExplained(true)}
      />
    </>
  );
}
