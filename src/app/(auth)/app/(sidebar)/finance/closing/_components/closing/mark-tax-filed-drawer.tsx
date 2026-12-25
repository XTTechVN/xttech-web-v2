'use client';

import React, { useState } from 'react';
import { Alert, Input, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { UnmatchedPurchasesPanel, useUnmatchedConfirm } from '@/components/finance/period-lock';
import { SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';

export interface MarkTaxFiledValues {
  taxFilingRef?: string;
  note?: string;
  confirmUnmatchedPurchases?: boolean;
  confirmInventoryMismatch?: boolean;
}

export interface MarkTaxFiledDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number | null;
  loading?: boolean;
  /** Trả true khi đánh dấu thành công */
  onConfirm: (payload: MarkTaxFiledValues) => Promise<boolean>;
}

// Dựng lại theo từng kỳ: ghi chú và ô xác nhận không dính sang kỳ khác
function TaxFiledForm({ year, month, loading, onClose, onConfirm }: Required<Pick<MarkTaxFiledDrawerProps, 'loading' | 'onClose' | 'onConfirm' | 'year'>> & { month: number }) {
  const [taxFilingRef, setTaxFilingRef] = useState('');
  const [note, setNote] = useState('');
  const check = useUnmatchedConfirm(year, [month], note, 'file');
  const { ready } = check;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const done = await onConfirm({
      taxFilingRef: taxFilingRef.trim() || undefined,
      note: note.trim() || undefined,
      ...check.payload,
    });
    if (!done) await check.refetch();
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <Alert variant="danger" title="Cảnh báo Khóa cứng Vĩnh viễn">
            Sau khi đánh dấu <strong>Đã nộp tờ khai thuế</strong>, kỳ kế toán này sẽ bị khóa cứng vĩnh viễn: KHÔNG thể mở khóa lại, KHÔNG thể sửa, ghi sổ, bỏ ghi sổ hay hủy chứng từ thuộc kỳ. Mọi sai sót phát hiện sau phải lập chứng từ điều chỉnh ở kỳ hiện tại.
          </Alert>
          <UnmatchedPurchasesPanel check={check} onClose={onClose} />
          <Input
            label="Số hồ sơ / Mã giao dịch Thuế điện tử"
            value={taxFilingRef}
            placeholder="VD: 1102026-TK-01GTGT..."
            onChange={(e) => setTaxFilingRef(e.target.value)}
            disabled={loading}
            fullWidth
          />
          <Textarea
            label={check.noteRequired ? `Ghi chú xác nhận (tối thiểu ${SETTLEMENT_NOTE_MIN_REASON} ký tự) *` : 'Ghi chú quyết toán / nộp tờ khai'}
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
          <Button type="submit" variant="danger" loading={loading} disabled={!ready} className="flex-1 md:flex-none">
            Xác nhận Khóa cứng Thuế
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function MarkTaxFiledDrawer({
  isOpen,
  onClose,
  year,
  month,
  loading = false,
  onConfirm,
}: MarkTaxFiledDrawerProps) {
  const title = `Đánh dấu Đã nộp tờ khai thuế Tháng ${month ?? ''}/${year}`;
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {isOpen && month !== null && <TaxFiledForm key={`${year}-${month}`} year={year} month={month} loading={loading} onClose={onClose} onConfirm={onConfirm} />}
    </Drawer>
  );
}
