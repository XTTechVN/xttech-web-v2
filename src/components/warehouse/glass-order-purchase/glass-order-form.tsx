'use client';

import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { showErrorToast } from '@/utils';
import { invalidateGlassOrders } from './glass-order-cache';

interface Props {
  title: string;
  orderCode: string;
  submitLabel: string;
  successMessage: string;
  errorMessage: string;
  disabled?: boolean;
  onSubmit: () => Promise<unknown>;
  onClose: () => void;
  children: ReactNode;
}

/** Khung chung của các ngăn kéo đơn kính: đầu, thân, nút lưu */
export function GlassOrderForm({
  title, orderCode, submitLabel, successMessage, errorMessage, disabled, onSubmit, onClose, children,
}: Props) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit();
      toast.success(successMessage);
      onClose();
    } catch (err: unknown) {
      showErrorToast(err, errorMessage);
    } finally {
      // Cả khi lỗi: đơn có thể vừa bị người khác đổi trạng thái hoặc ghi sổ
      invalidateGlassOrders(queryClient);
      setSaving(false);
    }
  };

  return (
    <>
      <DrawerHeader compact title={`${title} ${orderCode}`} onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4">{children}</div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button loading={saving} disabled={disabled} onClick={submit}>{submitLabel}</Button>
        </div>
      </DrawerFooter>
    </>
  );
}
