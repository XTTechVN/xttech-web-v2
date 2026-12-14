'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createStaffTasks, getProjects, updateStaffTask } from '@/actions';
import { Input, Textarea } from '@/components';
import { TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS } from '@/config';
import { Chip, DateTimeField, Select } from '@/components-remake';
import { useCan } from '@/hooks';
import { reportGuideSubmit } from '@/stores/useGuideStore';
import type { StaffTask, StaffTaskCategory, StaffTaskPriority } from '@/types';
import { showErrorToast } from '@/utils';
import { AssigneePicker } from './assignee-picker';
import { DUE_PRESETS, fmtDateTime, presetValue, refreshTasks, toInputValue } from './format';

export const TASK_FORM_ID = 'task-form';

interface Props {
  /** Có = sửa; không có = giao việc mới */
  initial?: StaffTask;
  onDone: () => void;
  onPendingChange: (pending: boolean) => void;
}

const STALE = 5 * 60 * 1000;

const defaultCreateDueAt = () => {
  const now = Date.now();
  const valid = DUE_PRESETS.map((p) => presetValue(p.key)).find((v) => new Date(v).getTime() > now);
  return valid ?? presetValue('tomorrow_1730');
};

// Giao việc hoặc sửa việc. Giao mới chọn được nhiều người (mỗi người một việc); sửa chỉ một người.
export function TaskForm({ initial, onDone, onPendingChange }: Props) {
  const { can } = useCan();
  // Sửa báo cáo tự tạo: không có ưu tiên, hạn, người nhận (backend khóa người làm và ngày làm)
  const noDeadline = initial?.hasDeadline === false;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState<string>(initial?.category ?? 'general');
  const [priority, setPriority] = useState<string>(initial?.priority ?? 'medium');
  const [dueAt, setDueAt] = useState(() => (initial?.dueAt ? toInputValue(new Date(initial.dueAt)) : defaultCreateDueAt()));
  const [projectId, setProjectId] = useState(initial?.projectId ? String(initial.projectId) : '');
  const [managerNote, setManagerNote] = useState(initial?.managerNote ?? '');
  const [assigneeIds, setAssigneeIds] = useState<string[]>(initial?.assigneeId ? [initial.assigneeId] : []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const touch = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: '' } : e));

  const projects = useQuery({
    queryKey: ['projects', 'task-selector'],
    queryFn: () => getProjects({ limit: 100 }),
    enabled: can('project:read'),
    staleTime: STALE,
  });

  const save = useMutation({
    mutationFn: async () => {
      const base = {
        title: title.trim(),
        description: description.trim() || null,
        category: category as StaffTaskCategory,
        projectId: projectId ? Number(projectId) : null,
        managerNote: managerNote.trim() || null,
      };
      if (noDeadline && initial) {
        await updateStaffTask(initial.id, base);
        return 1;
      }
      const full = { ...base, priority: priority as StaffTaskPriority, dueAt: new Date(dueAt).toISOString() };
      if (initial) {
        await updateStaffTask(initial.id, { ...full, assigneeId: assigneeIds[0] });
        return 1;
      }
      return (await createStaffTasks({ ...full, assigneeIds })).createdCount;
    },
    onSuccess: (count) => {
      refreshTasks();
      if (!initial) reportGuideSubmit('task.submit');
      toast.success(initial ? 'Đã cập nhật công việc' : `Đã giao việc cho ${count} nhân sự`);
      onDone();
    },
    onError: (e) => showErrorToast(e, 'Không thể lưu công việc'),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (title.trim().length < 3) next.title = 'Vui lòng nhập tiêu đề (ít nhất 3 ký tự)';
    if (noDeadline) {
      // không kiểm hạn
    } else if (!dueAt) {
      next.dueAt = 'Vui lòng chọn hạn hoàn thành';
    } else {
      const dueMs = new Date(dueAt).getTime();
      if (Number.isNaN(dueMs)) next.dueAt = 'Hạn hoàn thành không hợp lệ';
      else if (!initial && dueMs <= Date.now()) next.dueAt = 'Hạn hoàn thành phải lớn hơn thời điểm hiện tại';
    }
    if (!noDeadline && !assigneeIds.length) next.assignee = 'Vui lòng chọn nhân sự nhận việc';
    setErrors(next);
    if (Object.keys(next).length) return;
    onPendingChange(true);
    save.mutate(undefined, { onSettled: () => onPendingChange(false) });
  };

  return (
    <form id={TASK_FORM_ID} onSubmit={submit} className="flex flex-col gap-4">
      <div data-guide="task.title">
        <Input
          label="Tiêu đề *"
          placeholder="Ví dụ: Kiểm tra bản lề, nghiệm thu cửa tầng 2"
          fullWidth
          value={title}
          error={errors.title}
          onChange={(e) => {
            setTitle(e.target.value);
            touch('title');
          }}
        />
      </div>
      <div data-guide="task.category">
        <Select label="Phân loại" value={category} options={TASK_CATEGORY_OPTIONS} onChange={setCategory} />
      </div>
      <Select
        label="Dự án"
        value={projectId}
        options={(projects.data?.items ?? []).map((p) => ({ value: String(p.id), label: `${p.code} · ${p.name}` }))}
        onChange={setProjectId}
        placeholder="Không gắn dự án"
        clearLabel="Không gắn dự án"
        loading={projects.isLoading}
      />

      {!noDeadline && (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-500">Mức ưu tiên</span>
            <div className="grid grid-cols-[repeat(4,minmax(0,1fr))] gap-2">
              {TASK_PRIORITY_OPTIONS.map((o) => (
                <Chip key={o.value} selected={priority === o.value} onClick={() => setPriority(o.value)} className="px-1">
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>

          <div data-guide="task.due" className="flex flex-col gap-2">
            <DateTimeField
              label="Hạn hoàn thành *"
              mode="datetime"
              value={dueAt}
              min={!initial ? toInputValue(new Date()).slice(0, 10) : undefined}
              error={errors.dueAt}
              onChange={(v) => {
                setDueAt(v);
                touch('dueAt');
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              {DUE_PRESETS.map((p) => {
                const val = presetValue(p.key);
                // eslint-disable-next-line react-hooks/purity
                const past = !initial && new Date(val).getTime() <= Date.now();
                return (
                  <Chip
                    key={p.key}
                    selected={dueAt === val}
                    disabled={past}
                    className={past ? 'cursor-not-allowed opacity-40' : undefined}
                    onClick={() => {
                      setDueAt(val);
                      touch('dueAt');
                    }}
                  >
                    {p.label}
                  </Chip>
                );
              })}
            </div>
          </div>
        </>
      )}

      <Textarea
        label="Mô tả"
        placeholder="Nội dung cần làm, yêu cầu nghiệm thu"
        rows={3}
        fullWidth
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Input
        label="Ghi chú chỉ đạo"
        placeholder="Ví dụ: Chụp ảnh báo cáo sau khi xử lý"
        fullWidth
        value={managerNote}
        onChange={(e) => setManagerNote(e.target.value)}
      />

      {!noDeadline && (
        <AssigneePicker
          value={assigneeIds}
          onChange={(ids) => {
            touch('assignee');
            setAssigneeIds(ids);
          }}
          single={!!initial}
          error={errors.assignee}
          hint={initial ? `Hạn hiện tại: ${fmtDateTime(initial.dueAt)}` : undefined}
        />
      )}
    </form>
  );
}
