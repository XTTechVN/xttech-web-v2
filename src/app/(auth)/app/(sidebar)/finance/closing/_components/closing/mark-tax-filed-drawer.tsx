'use client';

import React, { useState } from 'react';
import { Alert, Input, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

export interface MarkTaxFiledDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number | null;
  loading?: boolean;
  onConfirm: (payload: { taxFilingRef?: string; note?: string }) => Promise<void>;
}

export function MarkTaxFiledDrawer({
  isOpen,
  onClose,
  year,
  month,
  loading = false,
  onConfirm,
}: MarkTaxFiledDrawerProps) {
  const [taxFilingRef, setTaxFilingRef] = useState('');
  const [note, setNote] = useState('');
  const title = `Đánh dấu Đã nộp tờ khai thuế Tháng ${month ?? ''}/${year}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      taxFilingRef: taxFilingRef.trim() || undefined,
      note: note.trim() || undefined,
    });
    setTaxFilingRef('');
    setNote('');
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <DrawerBody>
          <div className="space-y-4 pt-4">
            <Alert variant="danger" title="Cảnh báo Khóa cứng Vĩnh viễn">
              Sau khi đánh dấu <strong>Đã nộp tờ khai thuế</strong>, kỳ kế toán này sẽ bị khóa cứng vĩnh viễn: KHÔNG thể mở khóa lại, KHÔNG thể sửa, ghi sổ, bỏ ghi sổ hay hủy chứng từ thuộc kỳ. Mọi sai sót phát hiện sau phải lập chứng từ điều chỉnh ở kỳ hiện tại.
            </Alert>
            <Input
              label="Số hồ sơ / Mã giao dịch Thuế điện tử"
              value={taxFilingRef}
              placeholder="VD: 1102026-TK-01GTGT..."
              onChange={(e) => setTaxFilingRef(e.target.value)}
              disabled={loading}
              fullWidth
            />
            <Textarea
              label="Ghi chú quyết toán / nộp tờ khai"
              rows={2}
              value={note}
              placeholder="VD: Đã nộp tờ khai GTGT tháng 10/2026 lên Tổng cục Thuế..."
              onChange={(e) => setNote(e.target.value)}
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
            <Button type="submit" variant="danger" loading={loading} className="flex-1 md:flex-none">
              Xác nhận Khóa cứng Thuế
            </Button>
          </div>
        </DrawerFooter>
      </form>
    </Drawer>
  );
}
