'use client';

import React, { useEffect, useState } from 'react';
import { ConfirmDiscard, Drawer, DrawerHeader } from '@/components-remake';

export interface FormDrawerBodyProps {
  /** Đóng ngay (sau khi lưu xong) */
  onClose: () => void;
  /** Nút Hủy: hỏi lại nếu form đã đổi */
  onCancel: () => void;
  /** Form báo cho drawer biết dữ liệu đã đổi so với lúc mở */
  onDirtyChange: (dirty: boolean) => void;
}

interface FormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  children: (props: FormDrawerBodyProps) => React.ReactNode;
}

/**
 * Drawer cho form thêm/sửa: mọi đường đóng (nút X, Hủy, Esc, bấm nền) hỏi lại bằng `ConfirmDiscard`
 * khi form đã đổi. Nội dung form nhận `onDirtyChange` và gọi bằng `useFormDirty`.
 */
export function FormDrawer({ isOpen, onClose, title, width = 640, children }: FormDrawerProps) {
  const [dirty, onDirtyChange] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Form đã đóng (vd lưu xong) thì hộp hỏi lại không được sống sang lần mở sau
  if (!isOpen && confirmingDiscard) setConfirmingDiscard(false);

  const requestClose = () => {
    if (dirty) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={requestClose} label={title} width={width}>
        <DrawerHeader compact title={title} onClose={requestClose} />
        {isOpen && children({ onClose, onCancel: requestClose, onDirtyChange })}
      </Drawer>

      <ConfirmDiscard
        isOpen={isOpen && confirmingDiscard}
        onKeep={() => setConfirmingDiscard(false)}
        onDiscard={() => {
          setConfirmingDiscard(false);
          onClose();
        }}
      />
    </>
  );
}

/** Báo `FormDrawer` khi giá trị form khác lúc mở (so bằng JSON); truyền các state của form vào `values` */
export function useFormDirty(values: unknown, onDirtyChange: (dirty: boolean) => void) {
  const serialized = JSON.stringify(values);
  const [initial] = useState(serialized);
  const dirty = serialized !== initial;
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
}
