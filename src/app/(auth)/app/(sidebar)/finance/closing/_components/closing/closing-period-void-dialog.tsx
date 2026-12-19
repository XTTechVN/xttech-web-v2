'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ConfirmDelete } from '@/components-remake';
import { voidClosingPeriod } from '@/actions';
import type { ClosingPeriodSummary } from '@/types';
import { cn, showErrorToast, showSuccessToast } from '@/utils';
import { formatPeriodTitle } from './closing-period-detail-drawer';
import { getClosingErrorMessage } from './use-closing-preview';

const MIN_VOID_REASON_LEN = 5;

interface ClosingPeriodVoidDialogProps {
  target: ClosingPeriodSummary | null;
  onClose: () => void;
  onVoided?: () => void;
}

/** Hộp thoại xác nhận hủy kết chuyển kỳ (bắt buộc nhập lý do tối thiểu 5 ký tự) */
export function ClosingPeriodVoidDialog({ target, onClose, onVoided }: ClosingPeriodVoidDialogProps) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);

  const handleClose = () => {
    if (voiding) return;
    setReason('');
    setReasonError(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (!target) return;
    const trimmed = reason.trim();
    if (trimmed.length < MIN_VOID_REASON_LEN) {
      setReasonError(`Vui lòng nhập lý do hủy kết chuyển kỳ (tối thiểu ${MIN_VOID_REASON_LEN} ký tự).`);
      return;
    }
    setVoiding(true);
    try {
      await voidClosingPeriod(target.year, target.month, { reason: trimmed });
      const label = formatPeriodTitle(target.year, target.month);
      setReason('');
      setReasonError(null);
      onClose();
      showSuccessToast(`Đã hủy kết chuyển ${label}`);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      onVoided?.();
    } catch (err) {
      showErrorToast(getClosingErrorMessage(err, 'Không thể hủy kết chuyển kỳ'));
    } finally {
      setVoiding(false);
    }
  };

  return (
    <ConfirmDelete
      isOpen={target !== null}
      onClose={handleClose}
      tone="danger"
      warning=""
      confirmLabel="Hủy kết chuyển kỳ"
      title={target ? `Hủy kết chuyển ${formatPeriodTitle(target.year, target.month)}` : ''}
      pending={voiding}
      onConfirm={handleConfirm}
    >
      {target && (
        <div className="space-y-3">
          <p>
            {`Toàn bộ ${target.voucherCount} chứng từ kết chuyển của ${formatPeriodTitle(target.year, target.month)} sẽ bị hủy và xóa khỏi sổ cái.`}
          </p>
          <div className="space-y-1.5">
            <label htmlFor="closing-void-reason" className="block text-xs font-medium text-slate-700">
              Lý do hủy kết chuyển (bắt buộc, tối thiểu 5 ký tự)
            </label>
            <textarea
              id="closing-void-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                const val = e.target.value;
                setReason(val);
                if (reasonError && val.trim().length >= MIN_VOID_REASON_LEN) {
                  setReasonError(null);
                }
              }}
              placeholder="Ví dụ: Điều chỉnh hóa đơn đầu vào bổ sung trong kỳ..."
              aria-invalid={Boolean(reasonError)}
              className={cn(
                'w-full rounded-control border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2',
                reasonError
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-200 focus:border-primary focus:ring-primary/20',
              )}
            />
            {reasonError ? (
              <p role="alert" className="text-xs font-medium text-red-600">
                {reasonError}
              </p>
            ) : (
              reason.trim().length > 0 &&
              reason.trim().length < MIN_VOID_REASON_LEN && (
                <p className="text-xs text-slate-500">
                  {`Cần ít nhất ${MIN_VOID_REASON_LEN} ký tự (${reason.trim().length}/${MIN_VOID_REASON_LEN}).`}
                </p>
              )
            )}
          </div>
        </div>
      )}
    </ConfirmDelete>
  );
}
