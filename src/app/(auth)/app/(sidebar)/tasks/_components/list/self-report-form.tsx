'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createSelfReport, getProjects, updateSelfReport } from '@/actions';
import { Input, Textarea } from '@/components';
import { Chip, DateTimeField, Select } from '@/components-remake';
import { SELF_REPORT_STATUS_OPTIONS } from '@/config';
import { useCan } from '@/hooks';
import type { EvidenceMediaItem, StaffTask, StaffTaskSelfReportStatus } from '@/types';
import { showErrorToast } from '@/utils';
import { EvidenceField, MAX_EVIDENCE_FILES } from './evidence-field';
import { refreshTasks, SELF_REPORT_WINDOW_DAYS, vnDate } from './format';

export const SELF_REPORT_FORM_ID = 'self-report-form';

/** Trần tổng số tệp của một báo cáo (khớp backend) */
const MAX_TOTAL_FILES = 30;

interface Props {
  /** Có = sửa; không có = báo cáo mới */
  initial?: StaffTask;
  onDone: () => void;
  onPendingChange: (pending: boolean) => void;
}

// Nhân viên tự báo cáo việc đã làm: người làm, ưu tiên, hạn do backend tự gán
export function SelfReportForm({ initial, onDone, onPendingChange }: Props) {
  const { can } = useCan();
  const canPickProject = can('project:read');
  // Tải ảnh / video và trạng thái "Đang làm" đều cần quyền cập nhật công việc
  const canUpdate = can('staff_task:update');

  const [dates] = useState(() => ({ min: vnDate(SELF_REPORT_WINDOW_DAYS), max: vnDate() }));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [workDate, setWorkDate] = useState(initial ? (initial.workDate ?? '') : dates.max);
  // null = giữ nguyên trạng thái hiện tại (việc đang chờ hoặc đã hủy)
  const [status, setStatus] = useState<StaffTaskSelfReportStatus | null>(() => {
    if (!initial) return 'completed';
    return initial.status === 'in_progress' || initial.status === 'completed' ? initial.status : null;
  });
  const [projectId, setProjectId] = useState(initial?.projectId ? String(initial.projectId) : '');
  // null = chưa đụng tới tệp, khi sửa sẽ không gửi để giữ nguyên
  const [media, setMedia] = useState<EvidenceMediaItem[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Backend chỉ cho tối đa 10 tệp mới mỗi lần sửa: trần = số tệp cũ còn giữ + 10
  const savedUrls = new Set(initial?.completionMedia?.map((m) => m.url));
  const keptFiles = (media ?? initial?.completionMedia ?? []).filter((m) => savedUrls.has(m.url)).length;

  const touch = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: '' } : e));

  const projects = useQuery({
    queryKey: ['projects', 'task-selector'],
    queryFn: () => getProjects({ limit: 100 }),
    enabled: canPickProject,
    staleTime: 5 * 60 * 1000,
  });
  const projectOptions = (projects.data?.items ?? []).map((p) => ({ value: String(p.id), label: `${p.code} · ${p.name}` }));
  // Dự án đang gắn có thể không nằm trong 100 dòng đầu
  if (initial?.projectId && !projectOptions.some((o) => o.value === String(initial.projectId))) {
    projectOptions.unshift({ value: String(initial.projectId), label: `${initial.projectCode ?? ''} · ${initial.projectName ?? ''}` });
  }

  const save = useMutation({
    mutationFn: () => {
      const base = {
        title: title.trim(),
        description: description.trim() || null,
        ...(canPickProject && { projectId: projectId ? Number(projectId) : null }),
        ...(media && { completionMedia: media }),
      };
      if (!initial) return createSelfReport({ ...base, workDate, status: status ?? 'completed' });
      return updateSelfReport(initial.id, {
        ...base,
        ...(workDate !== initial.workDate && { workDate }),
        ...(status && status !== initial.status && { status }),
      });
    },
    onSuccess: () => {
      refreshTasks();
      toast.success(initial ? 'Đã cập nhật báo cáo' : 'Đã gửi báo cáo công việc');
      onDone();
    },
    onError: (e) => showErrorToast(e, 'Không thể lưu báo cáo'),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const next: Record<string, string> = {};
    const length = title.trim().length;
    if (length < 3 || length > 200) next.title = 'Tiêu đề từ 3 đến 200 ký tự';
    if (!workDate) next.workDate = `Chọn ngày làm, từ hôm nay lùi tối đa ${SELF_REPORT_WINDOW_DAYS} ngày`;
    setErrors(next);
    if (Object.keys(next).length) return;
    onPendingChange(true);
    save.mutate(undefined, { onSettled: () => onPendingChange(false) });
  };

  return (
    <form id={SELF_REPORT_FORM_ID} onSubmit={submit} className="flex flex-col gap-4">
      <Input
        label="Tiêu đề *"
        placeholder="Ví dụ: Thay gioăng cửa nhà anh Nam"
        fullWidth
        maxLength={200}
        value={title}
        error={errors.title}
        onChange={(e) => {
          setTitle(e.target.value);
          touch('title');
        }}
      />
      <DateTimeField
        label="Ngày làm *"
        value={workDate}
        min={dates.min}
        max={dates.max}
        error={errors.workDate || undefined}
        onChange={(v) => {
          setWorkDate(v);
          touch('workDate');
        }}
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-500">Trạng thái</span>
        <div className="grid grid-cols-2 gap-2">
          {SELF_REPORT_STATUS_OPTIONS.filter((o) => canUpdate || o.value !== 'in_progress').map((o) => (
            <Chip key={o.value} selected={status === o.value} onClick={() => setStatus(o.value)}>
              {o.label}
            </Chip>
          ))}
        </div>
      </div>
      {canPickProject && (
        <Select
          label="Dự án"
          value={projectId}
          options={projectOptions}
          onChange={setProjectId}
          placeholder="Không gắn dự án"
          clearLabel="Không gắn dự án"
          loading={projects.isLoading}
        />
      )}
      <Textarea label="Mô tả" placeholder="Đã làm những gì" rows={3} fullWidth value={description} onChange={(e) => setDescription(e.target.value)} />
      {canUpdate && (
        <EvidenceField
          value={media ?? initial?.completionMedia ?? []}
          max={Math.min(MAX_TOTAL_FILES, keptFiles + MAX_EVIDENCE_FILES)}
          onChange={setMedia}
          onBusyChange={(busy) => {
            setUploading(busy);
            onPendingChange(busy);
          }}
        />
      )}
    </form>
  );
}
