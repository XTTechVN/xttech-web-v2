'use client';

import { ConfirmDelete } from './confirm-delete';

interface Props {
  isOpen: boolean;
  /** Quay lại form đang nhập */
  onKeep: () => void;
  /** Đóng form và bỏ nội dung đang nhập */
  onDiscard: () => void;
}

/** Hỏi lại khi đóng form đang nhập dở; chỉ gọi khi form thật sự có thay đổi chưa lưu */
export function ConfirmDiscard({ isOpen, onKeep, onDiscard }: Props) {
  return (
    <ConfirmDelete
      isOpen={isOpen}
      title="Bỏ nội dung đang nhập?"
      pending={false}
      confirmLabel="Bỏ thay đổi"
      warning=""
      onClose={onKeep}
      onConfirm={onDiscard}
    >
      Nội dung bạn vừa nhập chưa được lưu và sẽ mất nếu đóng lúc này.
    </ConfirmDelete>
  );
}
