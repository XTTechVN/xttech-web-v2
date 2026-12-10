import { Loader2 } from 'lucide-react';
import { ASSISTANT_CAPABILITY_MAP } from '@/config/assistant';
import type { AssistantCapabilityKey } from '@/types';

/** Dòng trạng thái trong lúc chờ: tên công cụ đang chạy, hoặc "đang suy nghĩ" khi chưa có chữ nào */
export function ToolProgress({ tool }: { tool?: string | null }) {
  const label = tool ? (ASSISTANT_CAPABILITY_MAP[tool as AssistantCapabilityKey]?.running ?? 'Đang tra cứu') : 'Đang suy nghĩ';
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-slate-500">
      <Loader2 size={14} className="animate-spin" aria-hidden />
      {label}...
    </p>
  );
}
