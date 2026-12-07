'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, LockOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { closeAttendancePeriod, getAttendancePeriodLocks, reopenAttendancePeriod } from '@/actions';
import { Button, ConfirmDelete, Tag } from '@/components-remake';
import { useCan } from '@/hooks';
import { getErrorMessage } from '@/utils';

// Chốt công của tháng đang xem: nhãn trạng thái, nút chốt / mở lại (người có quyền) và hộp xác nhận; trang tự đặt từng phần
export function usePeriodLock(month: string) {
  const year = Number(month.slice(0, 4));
  const label = `${Number(month.slice(5, 7))}/${year}`;
  const { can } = useCan();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const locks = useQuery({
    queryKey: ['attendance-period-locks', year],
    queryFn: () => getAttendancePeriodLocks(year),
    enabled: year > 2000,
  });
  const locked = locks.data?.some((l) => l.month.startsWith(month)) ?? false;
  const toggle = useMutation({
    mutationFn: async () => {
      if (locked) await reopenAttendancePeriod(month);
      else await closeAttendancePeriod(month);
    },
    onSuccess: () => {
      toast.success(locked ? `Đã mở lại kỳ công ${label}` : `Đã chốt công ${label}`);
      setConfirming(false);
      qc.invalidateQueries({ queryKey: ['attendance-period-locks', year] });
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Không đổi được trạng thái kỳ công')),
  });

  const ready = !locks.isError && !!locks.data;
  return {
    // Nhãn trạng thái cạnh tên tháng
    status: locks.isError ? null : locks.isLoading ? (
      <span className="h-6 w-20 animate-pulse rounded-control bg-slate-100" />
    ) : (
      <Tag tone={locked ? 'amber' : 'slate'}>{locked ? 'Đã chốt' : 'Chưa chốt'}</Tag>
    ),
    // Nút chốt / mở lại trên thanh công cụ (chỉ người có quyền)
    action:
      ready && can('attendance_report:close_period') ? (
        <Button variant="outline" iconOnly="mobile" icon={locked ? <LockOpen size={16} /> : <Lock size={16} />} onClick={() => setConfirming(true)}>
          {locked ? 'Mở lại kỳ công' : 'Chốt công'}
        </Button>
      ) : null,
    dialog: (
      <ConfirmDelete
        isOpen={confirming}
        title={locked ? `Mở lại kỳ công ${label}?` : `Chốt công tháng ${label}?`}
        tone={locked ? 'primary' : 'danger'}
        confirmLabel={locked ? 'Mở lại' : 'Chốt công'}
        warning=""
        pending={toggle.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => toggle.mutate()}
      >
        {locked
          ? 'Mở lại để nhân sự và quản lý có thể sửa chấm công của tháng này.'
          : 'Sau khi chốt, chấm công của tháng này không sửa được nữa cho tới khi mở lại.'}
      </ConfirmDelete>
    ),
  };
}
