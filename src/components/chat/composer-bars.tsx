import { FolderKanban, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { ChatItemRef, ChatProjectRef, ChatReplyRef } from '@/types';
import { CHAT_ITEM_KINDS } from '@/utils/chat-items';

const CLOSE_BTN = 'inline-flex size-9 flex-none items-center justify-center rounded-full active:bg-slate-200 md:hover:bg-slate-200';

/** Dải phía trên ô nhập: đang sửa / đang trả lời một tin */
export function ContextBar({ label, detail, onClose, closeLabel }: { label: string; detail?: string; onClose: () => void; closeLabel: string }) {
  return (
    <motion.div
      // Nảy lên từ ô nhập; đóng thì mờ dần nhanh (cần `AnimatePresence` ở nơi dùng)
      initial={{ opacity: 0, y: 16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 480, damping: 20 }}
      className="mb-1 flex items-center gap-2 rounded-[14px] bg-slate-100 py-1 pl-3 pr-1 text-slate-500"
      role="status"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold">{label}</span>
        {detail && <span className="block truncate text-xs">{detail}</span>}
      </span>
      <button type="button" onClick={onClose} aria-label={closeLabel} className={CLOSE_BTN}>
        <X size={16} />
      </button>
    </motion.div>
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

/** Bản ghi đã chọn bằng lệnh /nghiphep, /khieunai, /chamcong, /tailieu, chờ gửi cùng tin */
export function ItemChip({ item, onRemove }: { item: ChatItemRef; onRemove: () => void }) {
  const Icon = CHAT_ITEM_KINDS[item.kind].icon;
  return (
    <div className="mb-2 flex items-center gap-2 rounded-control border border-slate-200 bg-white py-1 pl-3 pr-1 text-sm" role="status">
      <Icon size={18} aria-hidden className="flex-none text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-slate-900">{item.title}</span>
        <span className="block truncate text-xs text-slate-500">{item.detail}</span>
      </span>
      <button type="button" onClick={onRemove} aria-label={`Bỏ ${item.title}`} className={CLOSE_BTN}>
        <X size={16} />
      </button>
    </div>
  );
}
