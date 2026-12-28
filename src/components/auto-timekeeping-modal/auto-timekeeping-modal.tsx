'use client';

import { useCallback, useEffect, useState } from 'react';
import { Drawer, DrawerHeader } from '@/components-remake';
import { LeaveFormDrawer, type LeavePreset } from '@/components/leave-form';
import { LATE_QUESTION_MINUTES } from '@/config/attendance';
import { signOutApp, useAttendanceGate, useCan } from '@/hooks';
import { getLocalDateString } from '@/hooks/use-local-today';
import { useAttendanceGateStore } from '@/stores/useAttendanceGateStore';
import { DurationType, type Attendance, type AttendanceGateShift, type AttendanceReasonCode } from '@/types';
import { AutoTimekeepingSession } from './auto-timekeeping-session';
import { LateQuestion } from './late-question';
import { PunchFailureForm } from './punch-failure-form';
import { ShiftChoice, type ShiftChoiceValue } from './shift-choice';

export interface AutoTimekeepingModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  hasCheckedIn?: boolean;
  /** Form tự hiện khi tới giờ vào ca (xem `attendance-gate`): kèm lối tạo đơn nghỉ, không chấm được, đăng xuất */
  gated?: {
    /** Bắt buộc: không đóng được */
    blocking: boolean;
    /** Còn bước đang làm dở (đang gửi, đang hỏi, đang viết đơn): đừng gỡ form */
    onBusyChange: (busy: boolean) => void;
    /** Đã báo "Không chấm được" cho ca này */
    onReleased: (shift: AttendanceGateShift) => void;
  };
}

const EXTRA_BTN = 'min-h-11 cursor-pointer rounded-control px-2 text-sm text-primary transition active:bg-primary/10 md:min-h-9 md:hover:bg-primary/10';

const leavePreset = (shift: AttendanceGateShift): LeavePreset => ({
  date: getLocalDateString(),
  duration: shift.startTime < '12:00' ? DurationType.MORNING : DurationType.AFTERNOON,
});

export default function AutoTimekeepingModal({ open, onClose, onSuccess, hasCheckedIn = false, gated }: AutoTimekeepingModalProps) {
  const { can } = useCan();
  const { gate, recheck } = useAttendanceGate();
  const setManualOpen = useAttendanceGateStore((s) => s.setManualOpen);

  const [prevOpen, setPrevOpen] = useState(open);
  const [sessionKey, setSessionKey] = useState(() => (open ? 1 : 0));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [choice, setChoice] = useState<ShiftChoiceValue | null>(null);
  const [problem, setProblem] = useState<AttendanceReasonCode | null>(null);
  const [reporting, setReporting] = useState(false);
  const [late, setLate] = useState<Attendance | null>(null);
  const [leave, setLeave] = useState<LeavePreset | null>(null);

  const reset = useCallback(() => {
    setSessionKey((k) => k + 1);
    setChoice(null);
    setProblem(null);
    setReporting(false);
    setLate(null);
  }, []);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      reset();
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    if (open) recheck();
  }, [open, recheck]);

  const manualActive = !gated && (open || !!leave);
  useEffect(() => {
    if (!manualActive) return;
    setManualOpen(true);
    return () => setManualOpen(false);
  }, [manualActive, setManualOpen]);

  const busy = isSubmitting || !!late || !!leave;
  const onBusyChange = gated?.onBusyChange;
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const shift = gate?.shift ?? null;
  const finish = () => {
    setLate(null);
    onSuccess?.();
    onClose();
  };

  const handleSuccess = (attendance: Attendance) => {
    if (choice === 'leave') {
      // Máy chủ chỉ đưa lựa chọn này khi ca sau chưa có đơn nghỉ
      if (shift && can('leave_request:create')) setLeave(leavePreset(shift));
      reset();
      return finish();
    }
    const unexcused = (attendance.lateMinutes ?? 0) - (attendance.excusedLateMinutes ?? 0);
    const justArrived = !attendance.checkOut;
    if (justArrived && unexcused >= LATE_QUESTION_MINUTES && can('attendance_request:create')) return setLate(attendance);
    finish();
  };

  const close = () => {
    if (isSubmitting || gated?.blocking) return;
    if (late) return finish();
    onClose();
  };

  const isCheckout = choice ? choice === 'leave' : hasCheckedIn;
  const choosing = !choice && gate?.action === 'choose';
  const title = late ? 'Đã chấm công vào ca' : choosing ? 'Chấm công' : isCheckout ? 'Chấm công tan ca' : 'Chấm công vào ca';

  // Chọn nhầm ở bước chọn ca thì quay lại được
  const rechoose = choice && gate?.action === 'choose' && (
    <button
      type="button"
      className={EXTRA_BTN}
      disabled={isSubmitting}
      onClick={() => {
        setChoice(null);
        setProblem(null);
      }}
    >
      Chọn lại
    </button>
  );

  const extra = ((gated && shift) || rechoose) && (
    <div className="-mb-1 mt-2 flex flex-wrap items-center justify-center gap-x-3">
      {rechoose}
      {gated && shift && can('leave_request:create') && !choosing && (
        <button type="button" className={EXTRA_BTN} disabled={isSubmitting} onClick={() => setLeave(leavePreset(shift))}>
          Tạo đơn nghỉ phép
        </button>
      )}
      {gated && problem && (
        <button type="button" className={EXTRA_BTN} disabled={isSubmitting} onClick={() => setReporting(true)}>
          Không chấm được
        </button>
      )}
      {gated && (
        <button type="button" className={`${EXTRA_BTN} text-slate-500`} disabled={isSubmitting} onClick={() => void signOutApp()}>
          Đăng xuất
        </button>
      )}
    </div>
  );

  let body;
  if (late) {
    body = <LateQuestion attendance={late} onDone={finish} />;
  } else if (reporting && shift) {
    body = (
      <PunchFailureForm
        workShiftId={shift.id}
        suggested={problem}
        onBack={() => setReporting(false)}
        onDone={() => {
          setReporting(false);
          gated?.onReleased(shift);
        }}
      />
    );
  } else if (choosing && gate) {
    body = <ShiftChoice gate={gate} onChoose={setChoice} extra={extra} />;
  } else {
    // Đang viết đơn nghỉ ở lớp trên thì tắt camera của form này
    body = open && !leave && (
      <AutoTimekeepingSession
        key={`${sessionKey}-${choice ?? 'none'}`}
        isOpen={open}
        hasCheckedIn={isCheckout}
        closePrevious={choice === 'next'}
        notice={gated && shift && !choice ? `${shift.name} ${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)}. Chấm công để tiếp tục dùng ứng dụng.` : undefined}
        extra={extra}
        onStale={onClose}
        onSuccess={handleSuccess}
        onSubmittingChange={setIsSubmitting}
        onProblemChange={setProblem}
      />
    );
  }

  return (
    <>
      <Drawer isOpen={open} onClose={close} label={title}>
        <DrawerHeader compact title={title} onClose={gated?.blocking ? undefined : close} />
        {body}
      </Drawer>
      <LeaveFormDrawer isOpen={!!leave} preset={leave ?? undefined} onClose={() => setLeave(null)} />
    </>
  );
}
