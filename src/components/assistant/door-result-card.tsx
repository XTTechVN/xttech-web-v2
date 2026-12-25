import Link from 'next/link';
import { DoorOpen } from 'lucide-react';

interface Props {
  title: string;
  projectId: number;
  projectCode: string;
  projectName: string;
  /** Các dòng `<li>` của cửa; nhiều cửa thì cuộn trong khung */
  rows: React.ReactNode;
  skippedTitle: string;
  /** Các dòng `<li>` của cửa bỏ qua; rỗng thì không hiện khối */
  skippedRows: React.ReactNode[];
  /** Ghi chú và kết quả hoàn tác, đặt trên hàng nút */
  children?: React.ReactNode;
  /** Nút bên phải hàng cuối */
  action?: React.ReactNode;
  /** Đóng khung trợ lý khi mở dự án */
  onNavigate: () => void;
}

/** Khung chung của thẻ kết quả APEX ghi thẳng vào dự án: nêu rõ dự án để phát hiện ghi nhầm */
export function DoorResultCard(props: Props) {
  const { title, projectId, projectCode, projectName, rows, skippedTitle, skippedRows, children, action, onNavigate } = props;

  return (
    <div className="flex flex-col gap-2 rounded-block border border-slate-200/80 bg-white p-3">
      <div className="flex items-start gap-2">
        <DoorOpen size={18} className="mt-0.5 flex-none text-primary" aria-hidden />
        <div className="min-w-0">
          <p className="font-heading text-sm font-semibold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">
            Dự án {projectCode}: {projectName}
          </p>
        </div>
      </div>

      <ul className="flex max-h-56 flex-col divide-y divide-slate-100 overflow-y-auto">{rows}</ul>

      {skippedRows.length > 0 && (
        <div className="rounded-control bg-amber-50 px-2 py-1.5 text-sm">
          <p className="font-medium text-amber-900">{skippedTitle}</p>
          <ul className="max-h-40 overflow-y-auto">{skippedRows}</ul>
        </div>
      )}

      {children}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/app/projects/${projectId}?tab=positions`}
          onClick={onNavigate}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-2 md:min-h-10 md:hover:underline"
        >
          Mở dự án
        </Link>
        {action}
      </div>
    </div>
  );
}
