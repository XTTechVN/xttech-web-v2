'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createAdjustmentRequest, getUsers } from '@/actions';
import { Textarea } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { useCan } from '@/hooks';
import { localDay, showErrorToast } from '@/utils';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  /** Tab "Tất cả": thêm tăng ca cho người khác (chọn nhân sự); bỏ trống = đăng ký cho chính mình */
  pickUser?: boolean;
}

const minutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// Đăng ký tăng ca (cho mình) hoặc thêm tăng ca cho nhân sự khác; yêu cầu gửi tới người có quyền duyệt
export function OvertimeDrawer({ open, onClose, onSuccess, pickUser = false }: Props) {
  const { me, can } = useCan();
  const [userId, setUserId] = useState('');
  const [workDate, setWorkDate] = useState(() => localDay(new Date()));
  const [startTime, setStartTime] = useState('17:30');
  const [endTime, setEndTime] = useState('20:30');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ userId?: string; workDate?: string; time?: string; reason?: string }>({});

  const users = useQuery({
    queryKey: ['users', 'overtime-drawer'],
    queryFn: () => getUsers({ limit: 999 }),
    enabled: pickUser && open && can('user:read'),
  });
  const userOptions = (users.data?.items ?? []).map((u) => ({ value: u.id, label: u.fullName || u.username }));
  const title = pickUser ? 'Thêm tăng ca' : 'Đăng ký tăng ca';

  const hours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diff = minutes(endTime) - minutes(startTime);
    return diff > 0 ? Number((diff / 60).toFixed(1)) : 0;
  }, [startTime, endTime]);

  const save = useMutation({
    mutationFn: () =>
      createAdjustmentRequest({
        userId: pickUser ? userId : me!.user.id,
        requestType: 'overtime',
        workDate,
        requestedCheckIn: `${startTime}:00`,
        requestedCheckOut: `${endTime}:00`,
        reason: reason.trim(),
        status: 'pending',
      }),
    onSuccess: () => {
      toast.success(pickUser ? 'Đã thêm yêu cầu tăng ca' : 'Đã gửi yêu cầu đăng ký tăng ca');
      onSuccess?.();
      onClose();
    },
    onError: (e) => showErrorToast(e, 'Không thể tạo yêu cầu tăng ca'),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      userId: pickUser && !userId ? 'Vui lòng chọn nhân sự' : undefined,
      workDate: workDate ? undefined : 'Vui lòng chọn ngày tăng ca',
      time: hours > 0 ? undefined : 'Giờ kết thúc phải sau giờ bắt đầu',
      reason: reason.trim() ? undefined : 'Vui lòng nhập lý do tăng ca',
    };
    setErrors(next);
    if (next.userId || next.workDate || next.time || next.reason || !me) return;
    save.mutate();
  };

  return (
    <Drawer isOpen={open} onClose={onClose} label={title}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <form id="overtime-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          {pickUser && (
            <div>
              <Select label="Nhân sự *" placeholder="Chọn nhân sự" value={userId} options={userOptions} loading={users.isLoading} onChange={setUserId} />
              {errors.userId && <span className="mt-1.5 block text-xs text-red-500">{errors.userId}</span>}
            </div>
          )}
          <DateTimeField label="Ngày tăng ca *" value={workDate} onChange={setWorkDate} error={errors.workDate} />
          <div>
            <div className="grid grid-cols-2 gap-3">
              <DateTimeField label="Từ giờ *" mode="time" value={startTime} onChange={setStartTime} />
              <DateTimeField label="Đến giờ *" mode="time" value={endTime} onChange={setEndTime} />
            </div>
            <p className={`mt-1.5 text-xs ${errors.time ? 'text-red-500' : 'text-slate-500'}`}>
              {errors.time ?? (hours > 0 ? `Dự kiến ${hours} giờ` : 'Chọn khung giờ tăng ca')}
            </p>
          </div>
          <div>
            <Textarea
              label="Lý do / nội dung công việc *"
              placeholder="Ví dụ: Hoàn thiện gia công hệ nhôm cho dự án"
              rows={3}
              fullWidth
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            {errors.reason && <span className="mt-1.5 block text-xs text-red-500">{errors.reason}</span>}
          </div>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={save.isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="overtime-form" className="flex-1 md:flex-none" loading={save.isPending}>
            Gửi yêu cầu
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
