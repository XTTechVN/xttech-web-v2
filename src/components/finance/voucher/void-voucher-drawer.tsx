'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { unpostVoucher, voidVoucher } from '@/actions/finance';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { VoucherDetail, VoucherSummary } from '@/types';
import { VoucherSummaryBox } from './voucher-summary-box';

const TITLE = 'Hủy chứng từ kế toán';

export interface VoidVoucherDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voucher: VoucherSummary | VoucherDetail | null;
  onSuccess?: (voucher: VoucherDetail) => void;
}

function VoidVoucherFormBody({
  voucher,
  onClose,
  onSuccess,
}: {
  voucher: VoucherSummary | VoucherDetail;
  onClose: () => void;
  onSuccess?: (voucher: VoucherDetail) => void;
}) {
  const queryClient = useQueryClient();
  const [unpostReason, setUnpostReason] = useState('');
  const [reason, setReason] = useState('');
  const [isPostedLocally, setIsPostedLocally] = useState(voucher.status === 'posted');
  const [submitting, setSubmitting] = useState(false);

  const handleUnpostFirst = async () => {
    const trimmed = unpostReason.trim();
    if (trimmed.length < 5) {
      showErrorToast('Vui lòng nhập lý do bỏ ghi sổ cái (tối thiểu 5 ký tự).');
      return;
    }
    setSubmitting(true);
    try {
      const unposted = await unpostVoucher(voucher.id, { reason: trimmed });
      setIsPostedLocally(false);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast('Đã bỏ ghi sổ cái, bạn có thể nhập lý do để hủy chứng từ.');
      // Sổ đã đổi dù người dùng đóng hộp thoại mà không hủy: báo để làm mới cả query ngoài prefix ['finance']
      onSuccess?.(unposted);
    } catch (err) {
      showErrorToast(err, 'Không thể bỏ ghi sổ chứng từ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVoid = async () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      showErrorToast('Vui lòng nhập lý do hủy chứng từ (tối thiểu 3 ký tự).');
      return;
    }
    setSubmitting(true);
    try {
      const result = await voidVoucher(voucher.id, { voidReason: trimmed });
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã hủy chứng từ ${result.voucherNo}`);
      onSuccess?.(result);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Lỗi khi hủy chứng từ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <VoucherSummaryBox voucher={voucher} />

          {isPostedLocally && (
            <Alert variant="warning" title="Chứng từ đang ở trạng thái Đã ghi sổ cái">
              <div className="space-y-2.5">
                <p>
                  Để đảm bảo tính toàn vẹn Sổ Cái và Sổ Quỹ, cần <strong>Bỏ ghi sổ</strong> trước khi hủy chứng từ này.
                </p>
                <Textarea
                  label="Lý do bỏ ghi sổ (tối thiểu 5 ký tự) *"
                  rows={2}
                  fullWidth
                  disabled={submitting}
                  value={unpostReason}
                  placeholder="VD: Gỡ ghi sổ để hủy chứng từ lập nhầm ngày..."
                  onChange={(e) => setUnpostReason(e.target.value)}
                />
                <Button variant="outline" loading={submitting} onClick={handleUnpostFirst}>
                  Bỏ ghi sổ ngay
                </Button>
              </div>
            </Alert>
          )}

          <Textarea
            label="Lý do hủy chứng từ *"
            rows={3}
            fullWidth
            disabled={submitting || isPostedLocally}
            value={reason}
            placeholder="VD: Nhập trùng phiếu thu, sai số tiền hoặc khách hàng hủy giao dịch..."
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Đóng
          </Button>
          <Button
            variant="danger"
            loading={submitting}
            disabled={isPostedLocally}
            onClick={handleConfirmVoid}
            className="flex-1 md:flex-none"
          >
            Xác nhận hủy chứng từ
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function VoidVoucherDrawer({
  isOpen,
  onClose,
  voucher,
  onSuccess,
}: VoidVoucherDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {isOpen && voucher && (
        <VoidVoucherFormBody
          key={`${voucher.id}-${voucher.status}`}
          voucher={voucher}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Drawer>
  );
}
