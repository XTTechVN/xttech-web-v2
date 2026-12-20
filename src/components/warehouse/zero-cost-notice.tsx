import { AlertTriangle } from 'lucide-react';
import { cn } from '@/utils/cn';

// Cảnh báo phiếu xuất có vật tư chưa có giá vốn (vẫn cho duyệt); không có cảnh báo thì không hiện gì
export function ZeroCostNotice({ warnings, className }: { warnings?: string[]; className?: string }) {
  if (!warnings?.length) return null;
  return (
    <div role="alert" className={cn('flex gap-2 rounded-block border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800', className)}>
      <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
      <ul className="min-w-0 wrap-anywhere">
        {warnings.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}
