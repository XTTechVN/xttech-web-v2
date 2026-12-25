'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConfirmDiscard, Drawer, DrawerBody, DrawerHeader, TabState } from '@/components-remake';
import { getVoucher } from '@/actions/finance';
import type { VoucherDetail, VoucherType } from '@/types';
import type { VoucherEditorMode, VoucherPrefill } from '@/components/finance/voucher-editor';
import { VoucherFormBody } from './voucher-form-body';

export interface VoucherFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voucherId?: number | null;
  initialData?: VoucherDetail | null;
  defaultMode?: VoucherEditorMode;
  defaultVoucherType?: VoucherType;
  defaultBankAccountId?: number | null;
  defaultHasValidInvoice?: boolean;
  /** Điền sẵn chứng từ ngân hàng mới, luôn mở ở chế độ Kế toán */
  prefill?: VoucherPrefill | null;
  onSuccess?: (voucher: VoucherDetail) => void;
}

export function VoucherFormDrawer({
  isOpen,
  onClose,
  voucherId = null,
  initialData = null,
  defaultMode = 'workshop',
  defaultVoucherType = 'cash_payment',
  defaultBankAccountId = null,
  defaultHasValidInvoice = false,
  prefill = null,
  onSuccess,
}: VoucherFormDrawerProps) {
  const shouldFetch = isOpen && Boolean(voucherId) && !initialData;
  const { data: fetchedVoucher, isError, refetch } = useQuery({
    queryKey: ['finance', 'voucher', voucherId],
    queryFn: () => getVoucher(voucherId as number),
    enabled: shouldFetch,
  });

  const mode: VoucherEditorMode = prefill ? 'accountant' : defaultMode;
  const voucherType = prefill?.voucherType ?? defaultVoucherType;
  const prefillKey = prefill ? `-${prefill.bankAccountId}-${prefill.date}-${prefill.amount}` : '';

  const resolvedData = initialData || fetchedVoucher || null;
  // Đang sửa mà chưa có dữ liệu (đang tải, lỗi, mất mạng) thì không dựng form: form trống sẽ lưu thành chứng từ mới
  const isAwaitingVoucher = shouldFetch && !fetchedVoucher;
  const title = resolvedData
    ? `Chỉnh sửa chứng từ ${resolvedData.voucherNo}`
    : voucherId
      ? 'Chỉnh sửa chứng từ'
      : 'Lập chứng từ Kế toán / Phiếu Thu Chi';

  const dirtyRef = useRef(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Form đã đóng (vd lưu xong) thì hộp hỏi lại không được sống sang lần mở sau
  if (!isOpen && confirmingDiscard) setConfirmingDiscard(false);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  // Mọi đường đóng (nút X, Hủy, Esc, bấm nền) đều đi qua đây
  const requestClose = () => {
    if (dirtyRef.current) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={requestClose} label={title} width={1100}>
        <DrawerHeader compact title={title} onClose={requestClose} />
        {isOpen && (
          isAwaitingVoucher ? (
            <DrawerBody>
              <div className="pt-4">
                <TabState loading={!isError} error={isError} onRetry={() => refetch()} empty={false} emptyText="">
                  {null}
                </TabState>
              </div>
            </DrawerBody>
          ) : (
            <VoucherFormBody
              key={`${resolvedData?.id ?? 'new'}-${mode}-${voucherType}-${defaultBankAccountId ?? ''}-${defaultHasValidInvoice}${prefillKey}`}
              initialData={resolvedData}
              defaultMode={mode}
              defaultVoucherType={voucherType}
              defaultBankAccountId={defaultBankAccountId}
              defaultHasValidInvoice={defaultHasValidInvoice}
              prefill={prefill}
              onClose={onClose}
              onCancel={requestClose}
              onDirtyChange={handleDirtyChange}
              onSuccess={onSuccess}
            />
          )
        )}
      </Drawer>

      <ConfirmDiscard
        isOpen={isOpen && confirmingDiscard}
        onKeep={() => setConfirmingDiscard(false)}
        onDiscard={() => {
          setConfirmingDiscard(false);
          onClose();
        }}
      />
    </>
  );
}
