'use client';

import React, { useEffect, useState } from 'react';
import Modal from '@/components/modal/modal';
import { RegisterInlineForm } from './register-inline-form';

export interface RegisterModalProps {
  /** Điều khiển từ bên ngoài (nút bấm). Bỏ trống khi chỉ dùng `autoOpenDelayMs`. */
  isOpen?: boolean;
  onClose?: () => void;
  /** Tự mở modal sau N ms kể từ khi component mount (mỗi lần vào trang). */
  autoOpenDelayMs?: number;
}

/** Modal "Đăng ký sử dụng XT Tech XMS Fab" dùng chung cho các trang public. */
export function RegisterModal({ isOpen, onClose, autoOpenDelayMs }: RegisterModalProps) {
  const [isAutoOpen, setIsAutoOpen] = useState(false);

  useEffect(() => {
    if (autoOpenDelayMs === undefined) return;
    const timer = window.setTimeout(() => setIsAutoOpen(true), autoOpenDelayMs);
    return () => window.clearTimeout(timer);
  }, [autoOpenDelayMs]);

  const open = Boolean(isOpen) || isAutoOpen;
  const handleClose = () => {
    setIsAutoOpen(false);
    onClose?.();
  };

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      size="md"
      title="Đăng ký sử dụng XT Tech XMS Fab"
      className="max-w-lg border border-primary/20"
      bodyClassName="p-5 sm:p-6"
    >
      {/* key theo trạng thái mở để form reset mỗi lần mở lại */}
      <RegisterInlineForm key={String(open)} variant="modal" onBack={handleClose} />
    </Modal>
  );
}

export default RegisterModal;
