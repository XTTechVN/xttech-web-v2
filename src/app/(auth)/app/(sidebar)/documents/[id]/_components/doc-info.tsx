import { APPROVAL_STATUS_MAP, SHARE_SCOPE_MAP, type DocumentItem } from '@/types';
import { DocumentWorkflowStepper } from '@/components/documents/workflow-stepper';

export const day = (s?: string | null) => (s ? new Date(s).toLocaleDateString('vi-VN') : '–');
export const dayTime = (s?: string | null) =>
  s ? new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';

// Tiến trình duyệt - ban hành và bảng thông tin chung của tài liệu (kể cả người duyệt, thời điểm duyệt)
export function DocInfo({ d }: { d: DocumentItem }) {
  const rows: [string, string][] = [
    ['Mã', d.code],
    ['Thư mục', d.category?.name ?? d.categoryName ?? 'Thư mục gốc'],
    ['Phạm vi', SHARE_SCOPE_MAP[d.shareScope] ?? d.shareScope],
    ['Người tạo', d.createdBy?.fullName ?? '–'],
    ['Trạng thái duyệt', APPROVAL_STATUS_MAP[d.approvalStatus]?.label ?? d.approvalStatus],
  ];
  if (d.approver?.fullName) rows.push(['Người duyệt', d.approver.fullName]);
  if (d.approvedAt) rows.push(['Duyệt lúc', dayTime(d.approvedAt)]);
  const issuingDept = d.issuingDepartment?.name ?? d.issuingDepartmentName;
  if (issuingDept) rows.push(['Phòng ban ban hành', issuingDept]);
  rows.push(['Hiệu lực', `${day(d.effectiveDate)} → ${day(d.expirationDate)}`], ['Ngày tạo', dayTime(d.createdAt)]);

  return (
    <>
      <DocumentWorkflowStepper status={d.status} approvalStatus={d.approvalStatus} />
      <dl className="divide-y divide-slate-200 rounded-block border border-slate-200/80 bg-white text-sm">
        {rows.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-3 px-3 py-2">
            <dt className="flex-none text-slate-500">{k}</dt>
            <dd className="min-w-0 truncate text-right">{val}</dd>
          </div>
        ))}
      </dl>
      {d.approvalNote && d.approvalStatus === 'rejected' && (
        <p className="rounded-block border border-red-200 bg-red-50 p-3 text-sm text-red-800 [overflow-wrap:anywhere]">
          Lý do từ chối: {d.approvalNote}
        </p>
      )}
    </>
  );
}
