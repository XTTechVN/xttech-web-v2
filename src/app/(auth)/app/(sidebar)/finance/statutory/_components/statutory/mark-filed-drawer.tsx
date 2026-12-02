'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

export interface MarkFiledDrawerProps {
  /** Mã hồ sơ đang đánh dấu; null = đóng */
  filingId: number | null;
  /** Tên mẫu biểu hiển thị trên tiêu đề */
  formCode?: string;
  loading: boolean;
  onClose: () => void;
  onConfirm: (filingId: number, taxFilingRef: string) => Promise<void> | void;
}

const TITLE = 'Đánh dấu Đã nộp & Khóa kỳ';

function MarkFiledBody({
  filingId,
  formCode,
  loading,
  onClose,
  onConfirm,
}: Omit<MarkFiledDrawerProps, 'filingId'> & { filingId: number }) {
  const [taxFilingRef, setTaxFilingRef] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(filingId, taxFilingRef.trim());
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          {formCode && (
            <p className="text-sm text-slate-600">
              Tờ khai: <span className="font-mono font-semibold text-slate-900">{formCode}</span>
            </p>
          )}
          <Input
            label="Mã giao dịch nộp thuế / Số tiếp nhận CQT (tùy chọn)"
            value={taxFilingRef}
            placeholder="VD: GD-1102026-00981"
            onChange={(e) => setTaxFilingRef(e.target.value)}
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
          <Button type="submit" loading={loading} icon={<Lock size={16} />} className="flex-1 md:flex-none">
            Xác nhận Đã nộp & Khóa kỳ
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function MarkFiledDrawer({ filingId, onClose, ...props }: MarkFiledDrawerProps) {
  return (
    <Drawer isOpen={filingId !== null} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {filingId !== null && <MarkFiledBody filingId={filingId} onClose={onClose} {...props} />}
    </Drawer>
  );
}
