'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Button } from '@/components-remake';

interface Props {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Hộp xác nhận nhỏ giữa màn hình cho thao tác trên tin (thu hồi…), cùng kiểu với hộp chức năng khi bấm giữ một tin;
 * không phải trang đầy màn hình như `ConfirmDelete` trên điện thoại. Dùng trong `AnimatePresence`.
 * Đang xử lý thì Esc và bấm nền không đóng được.
 */
export function MessageConfirm({ title, children, confirmLabel, pending, onClose, onConfirm }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !pending && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, pending]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 p-6"
      onClick={() => !pending && onClose()}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, scale: 0.88, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-72 rounded-block bg-white p-4 shadow-xl"
      >
        <h2 className="font-heading text-base font-semibold text-slate-900">{title}</h2>
        <div className="mt-1.5 text-sm leading-relaxed text-slate-600">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Hủy
          </Button>
          <Button variant="danger" loading={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
