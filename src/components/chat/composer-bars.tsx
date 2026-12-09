import { FolderKanban, X } from 'lucide-react';
import type { ChatProjectRef, ChatReplyRef } from '@/types';

const CLOSE_BTN = 'inline-flex size-9 flex-none items-center justify-center rounded-full active:bg-slate-200 md:hover:bg-slate-200';

/** Dải phía trên ô nhập: đang sửa / đang trả lời một tin */
export function ContextBar({ label, detail, onClose, closeLabel }: { label: string; detail?: string; onClose: () => void; closeLabel: string }) {
  return (
    <div className="mb-2 flex items-center gap-2 rounded-control border-l-[3px] border-primary bg-slate-100 py-1 pl-3 pr-1 text-sm text-slate-700" role="status">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        {detail && <span className="block truncate text-xs text-slate-500">{detail}</span>}
      </span>
      <button type="button" onClick={onClose} aria-label={closeLabel} className={CLOSE_BTN}>
        <X size={16} />
      </button>
    </div>
  );
}

export const replyBarProps = (reply: ChatReplyRef) => ({ label: `Đang trả lời ${reply.name}`, detail: reply.text || 'Tin nhắn' });

/** Dự án đã chọn bằng lệnh /duan, chờ gửi cùng tin */
export function ProjectChip({ project, onRemove }: { project: ChatProjectRef; onRemove: () => void }) {
  return (
    <div className="mb-2 flex items-center gap-2 rounded-control border border-slate-200 bg-white py-1 pl-3 pr-1 text-sm" role="status">
      <FolderKanban size={18} aria-hidden className="flex-none text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-slate-900">{project.name}</span>
        <span className="block truncate text-xs tabular-nums text-slate-500">{project.code}</span>
      </span>
      <button type="button" onClick={onRemove} aria-label={`Bỏ dự án ${project.code}`} className={CLOSE_BTN}>
        <X size={16} />
      </button>
    </div>
  );
}
