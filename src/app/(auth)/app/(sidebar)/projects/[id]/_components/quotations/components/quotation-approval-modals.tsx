'use client';

import React, { useState } from 'react';
import { Button, Input, Modal } from '@/components';


export function ReasonModal({
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Trả lại báo giá cho sale" className="max-w-md w-full">
      {isOpen && <ReasonForm isSubmitting={isSubmitting} onClose={onClose} onConfirm={onConfirm} />}
    </Modal>
  );
}

// State nằm ở component con, chỉ mount khi modal mở nên luôn bắt đầu từ giá trị rỗng
function ReasonForm({
  isSubmitting,
  onClose,
  onConfirm,
}: {
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-4">
      <Input label="Lý do (bắt buộc)" value={reason} onChange={(e) => setReason(e.target.value)} fullWidth />
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Button variant="outline" size="sm" onClick={onClose}>
          Đóng
        </Button>
        <Button
          size="sm"
          disabled={reason.trim().length < 3 || isSubmitting}
          loading={isSubmitting}
          onClick={() => onConfirm(reason.trim())}
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
