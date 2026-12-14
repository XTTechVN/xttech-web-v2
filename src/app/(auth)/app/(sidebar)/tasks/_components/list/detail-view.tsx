'use client';

import Link from 'next/link';
import { DrawerSection, InfoRow, Tag } from '@/components-remake';
import type { StaffTask } from '@/types';
import { EvidenceViewer } from './evidence-field';
import { categoryLabel, deadlineOf, fmtDate, fmtDateTime, lateText, priorityOf, sourceLabel, statusLabel } from './format';

// Phần xem của drawer chi tiết. Việc không hạn (tự báo cáo): ẩn tiến độ hạn, ưu tiên, người giao
export function TaskDetailView({ task: t }: { task: StaffTask }) {
  const d = deadlineOf(t);
  const p = priorityOf(t);
  return (
    <>
      <h3
        className={`mb-4 text-base font-semibold [overflow-wrap:anywhere] ${t.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-900'}`}
      >
        {t.title}
      </h3>
      <DrawerSection title="Thông tin">
        <InfoRow label="Mã công việc">{t.code}</InfoRow>
        <InfoRow label="Trạng thái">{statusLabel(t)}</InfoRow>
        {t.hasDeadline && (
          <>
            <InfoRow label="Tiến độ hạn">
              <span className="flex flex-wrap items-center gap-1">
                <Tag tone={d.tone}>{d.label}</Tag>
                {t.isCompletedLate && t.lateMinutes > 0 && <span className="text-xs text-amber-700">{lateText(t.lateMinutes)}</span>}
              </span>
            </InfoRow>
            <InfoRow label="Ưu tiên">
              <Tag tone={p.tone}>{p.label}</Tag>
            </InfoRow>
          </>
        )}
        <InfoRow label="Phân loại">{categoryLabel(t)}</InfoRow>
        <InfoRow label="Nguồn việc">{sourceLabel(t)}</InfoRow>
      </DrawerSection>
      <DrawerSection title="Phân công">
        <InfoRow label="Thực hiện">{t.assigneeName || '–'}</InfoRow>
        {t.departmentName && <InfoRow label="Phòng ban">{t.departmentName}</InfoRow>}
        {t.hasDeadline && <InfoRow label="Người giao">{t.assignedByName || 'Hệ thống tự động'}</InfoRow>}
      </DrawerSection>
      {(t.projectId || t.warrantyVisitCode) && (
        <DrawerSection title="Liên quan">
          {t.projectId && (
            <InfoRow label="Dự án">
              <Link href={`/app/projects/${t.projectId}`} className="text-primary [overflow-wrap:anywhere]">
                {t.projectCode} · {t.projectName}
              </Link>
            </InfoRow>
          )}
          {t.warrantyVisitCode && <InfoRow label="Phiếu bảo hành">{t.warrantyVisitCode}</InfoRow>}
          {t.requesterPhone && (
            <InfoRow label="Khách">
              {t.requesterName || '–'} ·{' '}
              <a href={`tel:${t.requesterPhone}`} className="font-medium text-primary tabular-nums">
                {t.requesterPhone}
              </a>
            </InfoRow>
          )}
        </DrawerSection>
      )}
      <DrawerSection title="Thời gian">
        {t.hasDeadline ? (
          <>
            <InfoRow label="Ngày giao">{fmtDateTime(t.createdAt)}</InfoRow>
            <InfoRow label="Hạn">{fmtDateTime(t.dueAt)}</InfoRow>
          </>
        ) : (
          <>
            <InfoRow label="Ngày làm">{fmtDate(t.workDate)}</InfoRow>
            <InfoRow label="Ngày gửi">{fmtDateTime(t.createdAt)}</InfoRow>
          </>
        )}
        <InfoRow label="Hoàn thành">{fmtDateTime(t.completedAt)}</InfoRow>
      </DrawerSection>
      {t.description && (
        <DrawerSection title="Mô tả">
          <p className="whitespace-pre-line text-sm text-slate-900 [overflow-wrap:anywhere]">{t.description}</p>
        </DrawerSection>
      )}
      {t.managerNote && (
        <DrawerSection title="Ghi chú chỉ đạo">
          <p className="whitespace-pre-line text-sm text-slate-900 [overflow-wrap:anywhere]">{t.managerNote}</p>
        </DrawerSection>
      )}
      {t.completionNote && (
        <DrawerSection title="Kết quả thực hiện">
          <p className="whitespace-pre-line text-sm text-slate-900 [overflow-wrap:anywhere]">{t.completionNote}</p>
        </DrawerSection>
      )}
      {t.completionMedia?.length > 0 && (
        <DrawerSection title="Ảnh / video chứng thực">
          <EvidenceViewer items={t.completionMedia} />
        </DrawerSection>
      )}
    </>
  );
}
