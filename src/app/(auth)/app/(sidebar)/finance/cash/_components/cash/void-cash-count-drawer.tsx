'use client';

import React, { useState } from 'react';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { CashCountMinute } from '@/types';

export interface VoidCashCountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  minute: CashCountMinute | null;
  loading?: boolean;
  onConfirm: (reason: string) => Promise<void>;
}

export function VoidCashCountDrawer({
  isOpen,
  onClose,
  minute,
  loading = false,
  onConfirm,
}: VoidCashCountDrawerProps) {
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const title = `Hủy biên bản kiểm kê ${minute?.minuteNo || ''}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Vui lòng nhập lý do hủy biên bản kiểm kê (tối thiểu 3 ký tự).');
      return;
    }
    setErrorMsg(null);
    await onConfirm(trimmed);
    setReason('');
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <DrawerBody>
          <div className="space-y-1.5 pt-4">
            <Textarea
              label="Lý do hủy biên bản kiểm kê (≥ 3 ký tự) *"
              rows={3}
              fullWidth
              disabled={loading}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="VD: Kiểm đếm lại sai mệnh giá tiền, lập lại biên bản mới..."
            />
            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600">{errorMsg}</p>
            )}
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Đóng
            </Button>
            <Button type="submit" variant="danger" loading={loading} className="flex-1 md:flex-none">
              Xác nhận hủy
            </Button>
          </div>
        </DrawerFooter>
      </form>
    </Drawer>
  );
}
