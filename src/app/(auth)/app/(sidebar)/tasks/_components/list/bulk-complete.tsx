'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { bulkCompleteStaffTasks, completeStaffTask } from '@/actions';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { EvidenceMediaItem, StaffTask } from '@/types';
import { showErrorToast } from '@/utils';
import { EvidenceField } from './evidence-field';
import { fmtDate, fmtDateTime, refreshTasks } from './format';

/** Thanh hiện khi đã chọn việc: bỏ chọn hoặc hoàn thành hàng loạt */
export function BulkBar({ count, onClear, onComplete }: { count: number; onClear: () => void; onComplete: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-primary/20 bg-primary/5 px-3 py-2">
      <span className="text-sm text-slate-800">
        Đã chọn <b className="font-semibold tabular-nums text-primary">{count}</b> công việc
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={onClear}>
          Bỏ chọn
        </Button>
        <Button icon={<CheckCircle2 size={16} />} onClick={onComplete}>
          {`Hoàn thành (${count})`}
        </Button>
      </div>
    </div>
  );
}

interface Props {
  tasks: StaffTask[];
  isOpen: boolean;
  onClose: () => void;
  onDone: () => void;
}

function Form({ tasks, onClose, onDone }: Omit<Props, 'isOpen'>) {
  const [note, setNote] = useState('');
  const [media, setMedia] = useState<EvidenceMediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  // Mốc chốt lúc mở để cảnh báo "muộn" không đổi khi vẽ lại
  const [openedAt] = useState(() => Date.now());
  const late = tasks.filter((t) => t.hasDeadline && new Date(t.dueAt).getTime() < openedAt).length;

  const save = useMutation({
    mutationFn: async () => {
      const completionNote = note.trim() || null;
      if (tasks.length === 1) return completeStaffTask(tasks[0].id, { completionNote, completionMedia: media });
      return bulkCompleteStaffTasks({ taskIds: tasks.map((t) => t.id), completionNote, completionMedia: media });
    },
    onSuccess: () => {
      refreshTasks();
      toast.success(tasks.length === 1 ? 'Đã xác nhận hoàn thành công việc' : `Đã hoàn thành ${tasks.length} công việc`);
      onDone();
      onClose();
    },
    onError: (e) => showErrorToast(e, 'Không thể xác nhận hoàn thành'),
  });

  return (
    <>
      <DrawerHeader compact title={tasks.length > 1 ? `Hoàn thành ${tasks.length} công việc` : 'Hoàn thành công việc'} onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4">
          <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-block border border-slate-200/80">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 text-slate-900 [overflow-wrap:anywhere]">
                  <span className="font-semibold">{t.code}</span> · {t.title}
                </span>
                <span className="flex-none text-xs tabular-nums text-slate-500">
                  {t.hasDeadline ? `Hạn ${fmtDateTime(t.dueAt)}` : `Ngày làm ${fmtDate(t.workDate)}`}
                </span>
              </li>
            ))}
          </ul>
          {late > 0 && (
            <p className="rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Có {late} công việc đã quá hạn. Vẫn xác nhận được, hệ thống sẽ ghi nhận là hoàn thành muộn kèm số phút trễ.
            </p>
          )}
          <Textarea label="Kết quả thực hiện" placeholder="Tóm tắt kết quả đã xử lý" rows={4} fullWidth value={note} onChange={(e) => setNote(e.target.value)} />
          <EvidenceField value={media} onChange={setMedia} onBusyChange={setUploading} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={save.isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button className="flex-1 md:flex-none" loading={save.isPending} disabled={uploading} onClick={() => save.mutate()}>
            Xác nhận hoàn thành
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Hoàn thành một hoặc nhiều việc đã chọn trong danh sách
export function BulkCompleteDrawer({ tasks, isOpen, onClose, onDone }: Props) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Hoàn thành công việc" width={480}>
      {isOpen && tasks.length > 0 && <Form key={tasks.map((t) => t.id).join('-')} tasks={tasks} onClose={onClose} onDone={onDone} />}
    </Drawer>
  );
}
