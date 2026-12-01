import { Info } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Toast sau khi lưu bản tùy chỉnh từ mục mặc định hệ thống */
export const COPY_ON_SAVE_TOAST = 'Đã lưu thay đổi cho doanh nghiệp';

// Chú thích nhẹ khi chỉnh sửa bản mặc định hệ thống (lưu tự động thành bản tùy chỉnh của doanh nghiệp)
export function CopyOnSaveNotice({ className }: { className?: string }) {
  return (
    <p role="note" className={cn('flex items-start gap-2 rounded-control bg-amber-50 p-3 text-sm text-amber-800', className)}>
      <Info size={16} className="mt-0.5 flex-none" />
      <span>Bản mặc định hệ thống — thay đổi sẽ được lưu riêng cho doanh nghiệp (có thể khôi phục mặc định sau).</span>
    </p>
  );
}
