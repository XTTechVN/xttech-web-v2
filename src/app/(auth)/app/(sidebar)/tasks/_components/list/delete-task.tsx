'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { deleteSelfReport, deleteStaffTask } from '@/actions';
import { ConfirmDelete } from '@/components-remake';
import type { StaffTask } from '@/types';
import { showErrorToast } from '@/utils';
import { refreshTasks } from './format';

interface Props {
  task: StaffTask | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteTaskConfirm({ task, onClose, onDeleted }: Props) {
  const { mutate: remove, isPending } = useMutation({
    // Báo cáo tự tạo còn trong hạn sửa đi đường riêng, không cần quyền quản lý
    mutationFn: (t: StaffTask) => (t._can?.deleteSelfReport ? deleteSelfReport(t.id) : deleteStaffTask(t.id)),
    onSuccess: () => {
      refreshTasks();
      toast.success('Đã xóa công việc');
      onDeleted();
    },
    onError: (e) => showErrorToast(e, 'Không xóa được công việc'),
  });

  return (
    <ConfirmDelete isOpen={!!task} title="Xác nhận xóa công việc" pending={isPending} onClose={onClose} onConfirm={() => task && remove(task)}>
      Xóa công việc <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{task ? `${task.code} · ${task.title}` : ''}</strong>?
    </ConfirmDelete>
  );
}
