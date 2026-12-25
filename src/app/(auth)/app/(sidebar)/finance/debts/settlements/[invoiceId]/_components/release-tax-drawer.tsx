'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { releaseSettlementTaxVoucher } from '@/actions/finance';
import { Alert, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { RELEASE_TAX_ERROR_MAP, SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import type { PurchaseSettlement } from '@/types';
import { getErrorCode, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { useReloadSettlement } from './use-settlement-actions';

const TITLE = 'Gỡ chứng từ thuế';

interface ReleaseTaxProps {
  round: PurchaseSettlement;
  /** Chứng từ thuế có thể do vòng đối chiếu trước tạo ra */
  voucherNo: string | null;
  onClose: () => void;
}

function ReleaseForm({ round, voucherNo, onClose }: ReleaseTaxProps) {
  const [reason, setReason] = useState('');
  const reload = useReloadSettlement();
  const release = useMutation({
    mutationFn: () => releaseSettlementTaxVoucher(round.id, { reason: reason.trim() }),
    onSuccess: async () => {
      showSuccessToast('Đã gỡ chứng từ thuế');
      onClose();
      await reload();
    },
    onError: (e) => {
      const code = getErrorCode(e) ?? '';
      showErrorToast(getErrorMessage(e, RELEASE_TAX_ERROR_MAP[code] ?? 'Không thể gỡ chứng từ thuế'));
      // Màn hình đã cũ so với sổ
      if (code === 'WRONG_STATE' || code === 'TAX_VOUCHER_NOT_KEPT') void reload();
    },
  });

  return (
    <>
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <Alert variant="warning">
            {`Sẽ hủy chứng từ thuế${voucherNo ? ` ${voucherNo}` : ''}: thuế đầu vào và công nợ nhà cung cấp cùng giảm đúng số thuế trên chứng từ. Nếu đã trả đủ tiền, công nợ sẽ thành số trả trước cho đến khi đối chiếu lại.`}
          </Alert>
          <Textarea
            label={`Lý do gỡ (tối thiểu ${SETTLEMENT_NOTE_MIN_REASON} ký tự) *`}
            rows={3}
            maxLength={500}
            value={reason}
            disabled={release.isPending}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={release.isPending}>
            Đóng
          </Button>
          <Button
            variant="danger"
            loading={release.isPending}
            disabled={reason.trim().length < SETTLEMENT_NOTE_MIN_REASON}
            onClick={() => release.mutate()}
            className="flex-1 md:flex-none"
          >
            Xác nhận gỡ
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function ReleaseTaxDrawer({ round, voucherNo, onClose }: Omit<ReleaseTaxProps, 'round'> & { round: PurchaseSettlement | null }) {
  return (
    <Drawer isOpen={round !== null} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {round && <ReleaseForm key={round.id} round={round} voucherNo={voucherNo} onClose={onClose} />}
    </Drawer>
  );
}
