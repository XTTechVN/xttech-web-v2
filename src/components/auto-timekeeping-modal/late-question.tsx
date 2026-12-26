'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createAdjustmentRequest } from '@/actions';
import { Button, DateTimeField, DrawerBody, DrawerFooter } from '@/components-remake';
import { ATTENDANCE_REASON_LABELS } from '@/config/attendance';
import type { Attendance } from '@/types';
import { invalidateAdjustmentData, showErrorToast } from '@/utils';

interface Props {
  attendance: Attendance;
  onDone: () => void;
}

/** Giờ đầu ca = giờ vào trừ số phút trễ máy chủ đã tính */
function shiftStart(a: Attendance): string {
  const [h, m] = (a.checkIn ?? '00:00').split(':').map(Number);
  const total = (h * 60 + m - (a.lateMinutes ?? 0) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// Chấm vào trễ từ một tiếng: hỏi vừa đến hay quên chấm. Giờ chấm thật luôn được giữ, quên chấm thì gửi đơn sửa giờ vào.
export function LateQuestion({ attendance, onDone }: Props) {
  const [forgot, setForgot] = useState(false);
  const [time, setTime] = useState(() => shiftStart(attendance));

  const save = useMutation({
    mutationFn: () =>
      createAdjustmentRequest({
        attendanceId: attendance.id,
        userId: attendance.userId,
        requestType: 'check_in',
        workDate: attendance.workDate,
        oldCheckIn: attendance.checkIn ?? undefined,
        requestedCheckIn: `${time}:00`,
        reason: `${ATTENDANCE_REASON_LABELS.forgot} lúc vào ca`,
      }),
    onSuccess: () => {
      invalidateAdjustmentData();
      toast.success('Đã gửi đơn sửa giờ vào');
      onDone();
    },
    onError: (e) => showErrorToast(e, 'Không gửi được đơn sửa giờ vào'),
  });

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-5">
          <div>
            <h3 className="font-heading text-base font-semibold text-slate-900">Bạn vừa đến hay quên chấm?</h3>
            <p className="mt-1 text-sm text-slate-600">
              Hệ thống ghi giờ vào <span className="tabular-nums">{attendance.checkIn?.slice(0, 5)}</span>, trễ {attendance.lateMinutes} phút so với giờ vào ca.
            </p>
          </div>
          {forgot && <DateTimeField label="Giờ vào thực tế *" mode="time" value={time} onChange={setTime} error={time ? undefined : 'Vui lòng nhập giờ vào'} />}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" disabled={save.isPending} onClick={onDone}>
            Tôi vừa đến
          </Button>
          {forgot ? (
            <Button className="flex-1" disabled={!time} loading={save.isPending} onClick={() => save.mutate()}>
              Gửi đơn
            </Button>
          ) : (
            <Button className="flex-1" onClick={() => setForgot(true)}>
              Tôi quên chấm
            </Button>
          )}
        </div>
      </DrawerFooter>
    </>
  );
}
