'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

const TITLE = 'Duyệt nội bộ khoản chi không hóa đơn';

export interface ApproveInternalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voucherNo: string;
  loading?: boolean;
  onConfirm: (approvalNote?: string) => Promise<void>;
}

export function ApproveInternalDrawer({
  isOpen,
  onClose,
  voucherNo,
  loading = false,
  onConfirm,
}: ApproveInternalDrawerProps) {
  const [approvalNote, setApprovalNote] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(approvalNote.trim() || undefined);
    setApprovalNote('');
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <DrawerBody>
          <div className="space-y-4 pt-4">
            <p className="text-sm leading-relaxed text-slate-600">
              Xác nhận duyệt chi nội bộ cho chứng từ <strong>{voucherNo}</strong>. Lưu ý: Duyệt nội bộ chỉ phục vụ kiểm soát chi tiêu và giải trình thanh tra, không biến chi phí B4 thành chi phí được trừ thuế TNDN.
            </p>
            <Input
              label="Ghi chú người duyệt (Tùy chọn)"
              value={approvalNote}
              placeholder="VD: Đã kiểm tra thực tế mua vật tư ngoài công trình..."
              onChange={(e) => setApprovalNote(e.target.value)}
              disabled={loading}
              fullWidth
            />
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Hủy
            </Button>
            <Button
              type="submit"
              loading={loading}
              icon={<ShieldCheck size={16} />}
              className="flex-1 md:flex-none"
            >
              Xác nhận duyệt nội bộ
            </Button>
          </div>
        </DrawerFooter>
      </form>
    </Drawer>
  );
}
