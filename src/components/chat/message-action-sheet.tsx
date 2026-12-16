'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils/cn';
import type { MessageMenuItem } from './message-menu';
import { EmojiRow } from './message-reactions';

interface Props {
  items: MessageMenuItem[];
  onReact?: (emoji: string) => void;
  myReaction?: string;
  onClose: () => void;
}

/** Hộp nhỏ giữa màn hình khi bấm giữ một tin trên điện thoại: thả cảm xúc, trả lời, sửa, thu hồi… */
export function MessageActionSheet({ items, onReact, myReaction, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        role="menu" aria-label="Tùy chọn tin nhắn" onClick={(e) => e.stopPropagation()} className="w-full max-w-64 overflow-hidden rounded-block bg-white py-1 shadow-xl">
        {onReact && (
          <div className="border-b border-slate-100 px-1 pb-1 pt-0.5">
            <EmojiRow
              mine={myReaction}
              onPick={(emoji) => {
                onClose();
                onReact(emoji);
              }}
              className="justify-between"
            />
          </div>
        )}
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              item.onClick();
            }}
            className={cn('flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm', item.danger ? 'text-red-600 active:bg-red-50' : 'text-slate-700 active:bg-slate-50')}
          >
            {item.icon && <span className="flex-none">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </motion.div>
    </motion.div>
  );
}
