'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Input, Textarea } from '@/components';
import { periodMonths, UnmatchedPurchasesPanel, useUnmatchedConfirm } from '@/components/finance/period-lock';
import { SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import type { StatutoryFilingMarkFiledRequest, StatutoryPeriodType } from '@/types';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

export interface MarkFiledDrawerProps {
  /** Mã hồ sơ đang đánh dấu; null = đóng */
  filingId: number | null;
  /** Tên mẫu biểu hiển thị trên tiêu đề */
  formCode?: string;
  /** Kỳ của hồ sơ, để kiểm hàng chưa đối chiếu trước khi khóa */
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  loading: boolean;
  onClose: () => void;
  /** Trả true khi đánh dấu thành công */
  onConfirm: (filingId: number, payload: StatutoryFilingMarkFiledRequest) => Promise<boolean>;
}

const TITLE = 'Đánh dấu Đã nộp & Khóa kỳ';

function MarkFiledBody({
  filingId,
  formCode,
  taxYear,
  periodType,
  periodIndex,
  loading,
  onClose,
  onConfirm,
}: Omit<MarkFiledDrawerProps, 'filingId'> & { filingId: number }) {
  const [taxFilingRef, setTaxFilingRef] = useState('');

  const [note, setNote] = useState('');
  const check = useUnmatchedConfirm(taxYear, periodMonths(periodType, periodIndex), note, 'file');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!check.ready) return;
    const done = await onConfirm(filingId, { taxFilingRef: taxFilingRef.trim() || null, note: note.trim() || null, ...check.payload });
    if (done) onClose();
    else await check.refetch();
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
          <UnmatchedPurchasesPanel check={check} onClose={onClose} />
          {check.noteRequired && (
            <Textarea
              label={`Ghi chú xác nhận (tối thiểu ${SETTLEMENT_NOTE_MIN_REASON} ký tự) *`}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={loading}
              fullWidth
            />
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
          <Button type="submit" loading={loading} disabled={!check.ready} icon={<Lock size={16} />} className="flex-1 md:flex-none">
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
      {filingId !== null && <MarkFiledBody key={filingId} filingId={filingId} onClose={onClose} {...props} />}
    </Drawer>
  );
}
