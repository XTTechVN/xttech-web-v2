import { Info } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Toast sau khi lưu mục hệ thống thành bản sao của doanh nghiệp */
export const COPY_ON_SAVE_TOAST = 'Đã tạo bản sao cho doanh nghiệp';

// Báo trước khi lưu: sửa mục hệ thống sẽ tạo bản sao, bản gốc giữ nguyên
export function CopyOnSaveNotice({ className }: { className?: string }) {
  return (
    <p role="note" className={cn('flex items-start gap-2 rounded-control bg-amber-50 p-3 text-sm text-amber-800', className)}>
      <Info size={16} className="mt-0.5 flex-none" />
      <span>Đây là mục hệ thống. Khi lưu sẽ tạo bản sao cho doanh nghiệp; bản gốc không đổi.</span>
    </p>
  );
}
