import { PauseCircle } from 'lucide-react';

interface Props {
  message?: string;
  /** Hành động kèm theo, vd link sang trang quản lý */
  children?: React.ReactNode;
}

// Thông báo văn bản đang tạm ngừng ban hành (trang chi tiết văn bản và tài liệu)
export function DocumentSuspendedNotice({ message, children }: Props) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-block border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <PauseCircle size={20} className="mt-0.5 flex-none" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">Văn bản đang tạm ngừng ban hành</p>
        {message && <p className="mt-0.5 text-sm [overflow-wrap:anywhere]">{message}</p>}
        {children}
      </div>
    </div>
  );
}
