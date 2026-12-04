import { Loader2 } from 'lucide-react';

export function StudioLoadingBody() {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-slate-500">
      <Loader2 size={28} className="animate-spin text-primary" />
      Đang tải thiết kế cửa...
    </div>
  );
}
