'use client';

import React, { useEffect, useState } from 'react';
import Modal from '@/components/modal/modal';
import { isOrganizationRegistrationEngaged } from '@/hooks/use-organization-register';
import { RegisterInlineForm } from './register-inline-form';

export interface RegisterModalProps {
  /** Điều khiển từ bên ngoài (nút bấm). Bỏ trống khi chỉ dùng `autoOpenDelayMs`. */
  isOpen?: boolean;
  onClose?: () => void;
  /** Tự mở modal sau N ms kể từ khi component mount (mỗi lần vào trang). */
  autoOpenDelayMs?: number;
  /** Tự mở modal một lần khi người dùng cuộn tới (hoặc qua) phần tử có id này. */
  autoOpenOnReachId?: string;
}

/** Modal "Đăng ký sử dụng XT Tech XMS Fab" dùng chung cho các trang public. */
export function RegisterModal({ isOpen, onClose, autoOpenDelayMs, autoOpenOnReachId }: RegisterModalProps) {
  const [isAutoOpen, setIsAutoOpen] = useState(false);
  // Đang gửi hoặc đang hiện tài khoản vừa tạo: chỉ đóng bằng nút
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (autoOpenDelayMs === undefined) return;
    const timer = window.setTimeout(() => {
      // Khách đang điền form khác hoặc đang xem tài khoản vừa tạo thì không chen ngang
      if (!isOrganizationRegistrationEngaged()) setIsAutoOpen(true);
    }, autoOpenDelayMs);
    return () => window.clearTimeout(timer);
  }, [autoOpenDelayMs]);

  useEffect(() => {
    if (!autoOpenOnReachId) return;
    const target = document.getElementById(autoOpenOnReachId);
    if (!target) return;
    const observer = new IntersectionObserver((entries) => {
      // Chạm tới mục, hoặc đã cuộn vượt qua mục (nhảy nhanh bằng thanh dot) → mở đúng 1 lần
      if (entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top < 0)) {
        if (!isOrganizationRegistrationEngaged()) setIsAutoOpen(true);
        observer.disconnect();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [autoOpenOnReachId]);

  const open = Boolean(isOpen) || isAutoOpen;
  const handleClose = () => {
    setIsAutoOpen(false);
    onClose?.();
  };

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      dismissible={!isLocked}
      size="md"
      title="Đăng ký sử dụng XT Tech XMS Fab"
      className="max-w-lg border border-primary/20"
      bodyClassName="p-5 sm:p-6"
    >
      {/* key theo trạng thái mở để form reset mỗi lần mở lại */}
      <RegisterInlineForm
        key={String(open)}
        variant="modal"
        onLockChange={setIsLocked}
        onBack={handleClose}
      />
    </Modal>
  );
}

export default RegisterModal;
