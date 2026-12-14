'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { completeStaffTask, startStaffTask, reopenStaffTask } from '@/actions';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, IconAction } from '@/components-remake';
import type { EvidenceMediaItem, StaffTask } from '@/types';
import { showErrorToast } from '@/utils';
import { TaskDetailView } from './detail-view';
import { EvidenceField } from './evidence-field';
import { fmtDateTime, isOpenTask, refreshTasks } from './format';
import { SELF_REPORT_FORM_ID, SelfReportForm } from './self-report-form';
import { TASK_FORM_ID, TaskForm } from './task-form';

interface Props {
  task: StaffTask | null;
  canEdit: boolean;
  canDelete: boolean;
  /** Được hoàn thành / mở lại việc này (quản lý hoặc người được giao) */
  canAct: (t: StaffTask) => boolean;
  onClose: () => void;
  onDelete: (t: StaffTask) => void;
  onWarranty: (t: StaffTask) => void;
}

// Xem nhanh một công việc; Sửa và Hoàn thành diễn ra ngay trong drawer này
export function TaskDrawer({ task: t, canEdit, canDelete, canAct, onClose, onDelete, onWarranty }: Props) {
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [note, setNote] = useState('');
  const [media, setMedia] = useState<EvidenceMediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  // Mốc thời gian chốt lúc mở màn hoàn thành để cảnh báo "muộn" không đổi khi vẽ lại
  const [openedAt, setOpenedAt] = useState(0);

  const close = () => {
    setEditing(false);
    setCompleting(false);
    setNote('');
    setMedia([]);
    setUploading(false);
    onClose();
  };

  const cancelComplete = () => {
    setCompleting(false);
    setMedia([]);
    setUploading(false);
  };

  const complete = useMutation({
    mutationFn: () => completeStaffTask(t!.id, { completionNote: note.trim() || null, completionMedia: media }),
    onSuccess: () => {
      refreshTasks();
      toast.success('Đã xác nhận hoàn thành công việc');
      close();
    },
    onError: (e) => showErrorToast(e, 'Không thể xác nhận hoàn thành'),
  });

  const start = useMutation({
    mutationFn: () => startStaffTask(t!.id),
    onSuccess: () => {
      refreshTasks();
      toast.success('Đã bắt đầu thực hiện công việc');
    },
    onError: (e) => showErrorToast(e, 'Không thể bắt đầu công việc'),
  });

  const reopen = useMutation({
    mutationFn: () => reopenStaffTask(t!.id, { reason: 'Mở lại để kiểm tra bổ sung' }),
    onSuccess: () => {
      refreshTasks();
      toast.success('Đã mở lại công việc');
      close();
    },
    onError: (e) => showErrorToast(e, 'Không mở lại được công việc'),
  });

  const open = !!t && isOpenTask(t);
  const act = !!t && canAct(t);
  const warranty = !!t && open && act && !!t.warrantyVisitId && !!t.projectId;
  const late = !!t && completing && t.hasDeadline && new Date(t.dueAt).getTime() < openedAt;
  const selfEdit = !!t?._can?.updateSelfReport;
  const canReopen = t?._can?.reopen !== false;

  return (
    <Drawer isOpen={!!t} onClose={close} label="Chi tiết công việc" width={520}>
      {t && (
        <>
          <DrawerHeader
            compact
            title={editing ? 'Chỉnh sửa công việc' : completing ? 'Hoàn thành công việc' : 'Công việc'}
            onClose={close}
            actions={
              !editing &&
              !completing && (
                <>
                  {(selfEdit || (canEdit && open)) && (
                    <IconAction label="Sửa" onClick={() => setEditing(true)}>
                      <Pencil size={16} />
                    </IconAction>
                  )}
                  {(canDelete || t._can?.deleteSelfReport) && (
                    <IconAction label="Xóa" danger onClick={() => onDelete(t)}>
                      <Trash2 size={16} />
                    </IconAction>
                  )}
                </>
              )
            }
          />
          <DrawerBody>
            <div className="pt-4">
              {editing && selfEdit ? (
                <SelfReportForm key={t.id} initial={t} onDone={close} onPendingChange={setPending} />
              ) : editing ? (
                <TaskForm key={t.id} initial={t} onDone={close} onPendingChange={setPending} />
              ) : completing ? (
                <div className="flex flex-col gap-4">
                  <p className="text-sm text-slate-900 [overflow-wrap:anywhere]">
                    <span className="font-semibold">{t.code}</span> · {t.title}
                  </p>
                  {late && (
                    <p className="rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      Việc đã quá hạn ({fmtDateTime(t.dueAt)}). Vẫn xác nhận được, hệ thống sẽ ghi nhận là hoàn thành muộn.
                    </p>
                  )}
                  <Textarea
                    label="Kết quả thực hiện"
                    placeholder="Tóm tắt kết quả đã xử lý"
                    rows={4}
                    fullWidth
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <EvidenceField value={media} onChange={setMedia} onBusyChange={setUploading} />
                </div>
              ) : (
                <TaskDetailView task={t} />
              )}
            </div>
          </DrawerBody>
          {(editing || completing || (act && (open || canReopen))) && (
            <DrawerFooter>
              <div className="flex justify-end gap-2">
                {editing || completing ? (
                  <>
                    <Button
                      variant="outline"
                      className="flex-1 md:flex-none"
                      disabled={pending || complete.isPending}
                      onClick={() => (editing ? setEditing(false) : cancelComplete())}
                    >
                      Hủy
                    </Button>
                    {editing ? (
                      <Button type="submit" form={selfEdit ? SELF_REPORT_FORM_ID : TASK_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
                        Lưu
                      </Button>
                    ) : (
                      <Button className="flex-1 md:flex-none" loading={complete.isPending} disabled={uploading} onClick={() => complete.mutate()}>
                        Xác nhận hoàn thành
                      </Button>
                    )}
                  </>
                ) : open ? (
                  <>
                    {warranty && (
                      <Button variant="outline" className="flex-1 md:flex-none" onClick={() => onWarranty(t)}>
                        Biên bản bảo hành
                      </Button>
                    )}
                    {t.status === 'pending' && (
                      <Button variant="outline" className="flex-1 md:flex-none" loading={start.isPending} onClick={() => start.mutate()}>
                        Bắt đầu làm
                      </Button>
                    )}
                    <Button
                      className="flex-1 md:flex-none"
                      onClick={() => {
                        setOpenedAt(Date.now());
                        setCompleting(true);
                      }}
                    >
                      Hoàn thành
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" className="flex-1 md:flex-none" loading={reopen.isPending} onClick={() => reopen.mutate()}>
                    Mở lại
                  </Button>
                )}
              </div>
            </DrawerFooter>
          )}
        </>
      )}
    </Drawer>
  );
}
