'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createAdjustmentRequest, getUsers, updateAdjustmentRequest } from '@/actions';
import { Textarea } from '@/components';
import { DateTimeField, Select } from '@/components-remake';
import { useCan } from '@/hooks';
import { useAuthStore } from '@/stores';
import { reportGuideSubmit } from '@/stores/useGuideStore';
import type { Attendance, AttendanceAdjustmentRequest, RequestType } from '@/types';
import { isLateEarlyType, showErrorToast } from '@/utils';
import { fmtDate, hhmm, invalidateAdjustmentData, personName, TYPES, touchesIn, touchesOut } from './format';

export const ADJUSTMENT_FORM_ID = 'adjustment-form';

const LATE_EARLY = TYPES.filter((t) => isLateEarlyType(t.value));

const FROM_ATTENDANCE = [{ value: 'check_in', label: 'Bổ sung check-in' }, { value: 'check_out', label: 'Bổ sung check-out' }, ...LATE_EARLY];

const FREE_CREATE = [{ value: 'forgot_attendance', label: 'Quên chấm công' }, ...LATE_EARLY];

// Khi sửa: đơn muộn/sớm và khiếu nại sửa giờ không đổi qua lại; tăng ca chỉ hiện nếu đơn đang là tăng ca
const editTypeOptions = (current: string) =>
  isLateEarlyType(current) ? LATE_EARLY : TYPES.filter((t) => !isLateEarlyType(t.value) && (t.value !== 'overtime' || current === 'overtime'));

interface Props {
  /** Có = sửa khiếu nại */
  initial?: AttendanceAdjustmentRequest;
  /** Có = tạo khiếu nại cho một bản ghi chấm công cụ thể (từ bảng chấm công) */
  attendance?: Attendance | null;
  onDone: () => void;
  onPendingChange: (pending: boolean) => void;
}

// Tạo hoặc sửa khiếu nại chấm công (≤ 6 ô nên làm trong drawer đang mở, không mở thêm lớp)
export function AdjustmentForm({ initial, attendance, onDone, onPendingChange }: Props) {
  const { isWide } = useCan();
  const me = useAuthStore((s) => s.user);
  // create phạm vi dept/org được khiếu nại hộ người khác; own chỉ cho chính mình
  const pickUser = !initial && !attendance && isWide('attendance_request:create');

  const [userId, setUserId] = useState(initial?.userId ?? attendance?.userId ?? (pickUser ? '' : (me?.id ?? '')));
  const [type, setType] = useState<RequestType>(initial?.requestType ?? (attendance ? 'check_in' : 'forgot_attendance'));
  const [workDate, setWorkDate] = useState(initial?.workDate ?? attendance?.workDate?.slice(0, 10) ?? '');
  const [reqIn, setReqIn] = useState(hhmm(initial?.requestedCheckIn));
  const [reqOut, setReqOut] = useState(hhmm(initial?.requestedCheckOut));
  const [reason, setReason] = useState(initial?.reason ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const users = useQuery({ queryKey: ['users', 'adjustment-form'], queryFn: () => getUsers({ limit: 9999 }), enabled: pickUser });
  const userOptions = (users.data?.items ?? []).map((u) => ({ value: String(u.id), label: personName(u) }));

  const needIn = touchesIn(type);
  const needOut = touchesOut(type);
  const lateEarly = isLateEarlyType(type);
  // Đơn muộn/sớm cho sửa ngày: ca qua đêm phải ghi ngày bắt đầu ca
  const fixedDate = !!attendance && !lateEarly;
  const date = fixedDate ? (attendance?.workDate.slice(0, 10) ?? '') : workDate;
  const inLabel = lateEarly ? 'Giờ dự kiến đến' : 'Giờ vào đề nghị';
  const outLabel = lateEarly ? 'Giờ dự kiến về' : 'Giờ ra đề nghị';

  const touch = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: '' } : e));

  const save = useMutation({
    mutationFn: async () => {
      const times = { requestedCheckIn: needIn ? reqIn || undefined : undefined, requestedCheckOut: needOut ? reqOut || undefined : undefined };
      if (initial) {
        await updateAdjustmentRequest(initial.id, { requestType: type, workDate: date, reason: reason.trim(), ...times });
        return;
      }
      await createAdjustmentRequest({
        userId,
        requestType: type,
        workDate: date,
        attendanceId: attendance && !lateEarly ? Number(attendance.id) : undefined,
        oldCheckIn: attendance && type === 'check_in' ? hhmm(attendance.checkIn) || undefined : undefined,
        oldCheckOut: attendance && type === 'check_out' ? hhmm(attendance.checkOut) || undefined : undefined,
        reason: reason.trim(),
        status: 'pending',
        ...times,
      });
    },
    onSuccess: () => {
      invalidateAdjustmentData();
      if (!initial) reportGuideSubmit('attendance_request.submit');
      toast.success(initial ? 'Cập nhật khiếu nại thành công' : 'Gửi khiếu nại thành công');
      onDone();
    },
    onError: (e) => showErrorToast(e, initial ? 'Không thể cập nhật khiếu nại' : 'Không thể tạo khiếu nại'),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!userId) next.userId = 'Vui lòng chọn nhân sự';
    if (!date) next.workDate = 'Vui lòng chọn ngày làm việc';
    if (needIn && !reqIn) next.reqIn = `Vui lòng nhập ${inLabel.toLowerCase()}`;
    if (needOut && !reqOut) next.reqOut = `Vui lòng nhập ${outLabel.toLowerCase()}`;
    if (!reason.trim()) next.reason = 'Vui lòng nhập lý do';
    setErrors(next);
    if (Object.keys(next).length) return;
    onPendingChange(true);
    save.mutate(undefined, { onSettled: () => onPendingChange(false) });
  };

  const old = attendance && !lateEarly && (type === 'check_in' ? hhmm(attendance.checkIn) : hhmm(attendance.checkOut));

  return (
    <form id={ADJUSTMENT_FORM_ID} onSubmit={submit} className="flex flex-col gap-4">
      {pickUser && (
        <div data-guide="attendance_request.user">
          <Select
            label="Nhân sự *"
            placeholder="Chọn nhân sự"
            value={userId}
            options={userOptions}
            loading={users.isLoading}
            onChange={(v) => {
              setUserId(v);
              touch('userId');
            }}
          />
          {errors.userId && <span className="mt-1.5 block text-xs text-red-500">{errors.userId}</span>}
        </div>
      )}
      {attendance && <p className="text-sm text-slate-600">Chấm công ngày {fmtDate(attendance.workDate)}</p>}
      {attendance && <Select label="Loại khiếu nại" value={type} options={FROM_ATTENDANCE} onChange={(v) => setType(v as RequestType)} />}
      {!initial && !attendance && (
        <div data-guide="attendance_request.type">
          <Select label="Loại khiếu nại" value={type} options={FREE_CREATE} onChange={(v) => setType(v as RequestType)} />
        </div>
      )}
      {initial && <Select label="Loại khiếu nại" value={type} options={editTypeOptions(initial.requestType)} onChange={(v) => setType(v as RequestType)} />}
      {!fixedDate && (
        <div data-guide="attendance_request.date">
          <DateTimeField
            label={lateEarly ? 'Ngày bắt đầu ca *' : 'Ngày làm việc *'}
            value={workDate}
            onChange={(v) => {
              setWorkDate(v);
              touch('workDate');
            }}
            error={errors.workDate}
          />
        </div>
      )}
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
        {needIn && (
          <div data-guide="attendance_request.check_in" className={needOut ? undefined : 'col-span-2'}>
            <DateTimeField
              label={`${inLabel} *`}
              mode="time"
              value={reqIn}
              onChange={(v) => {
                setReqIn(v);
                touch('reqIn');
              }}
              error={errors.reqIn}
            />
          </div>
        )}
        {needOut && (
          <div data-guide="attendance_request.check_out" className={needIn ? undefined : 'col-span-2'}>
            <DateTimeField
              label={`${outLabel} *`}
              mode="time"
              value={reqOut}
              onChange={(v) => {
                setReqOut(v);
                touch('reqOut');
              }}
              error={errors.reqOut}
            />
          </div>
        )}
      </div>
      {old && <p className="-mt-2 text-xs text-slate-500">Hiện tại: {old}</p>}
      <div data-guide="attendance_request.reason">
        <Textarea
          label="Lý do *"
          placeholder="Nhập lý do khiếu nại"
          rows={3}
          fullWidth
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            touch('reason');
          }}
        />
      </div>
      {errors.reason && <span className="-mt-3 block text-xs text-red-500">{errors.reason}</span>}
    </form>
  );
}
