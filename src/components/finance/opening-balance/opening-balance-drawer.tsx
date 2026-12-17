'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConfirmDiscard, Drawer, DrawerBody, DrawerHeader, TabState } from '@/components-remake';
import { getOpeningBalances } from '@/actions/finance';
import { getLocalDateString } from '@/hooks/use-local-today';
import type { VoucherDetail } from '@/types';
import { useVoucherLookups } from '@/components/finance/voucher-editor';
import { OpeningBalanceBody } from './opening-balance-body';

export interface OpeningBalanceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (voucher: VoucherDetail) => void;
}

const TITLE = 'Nhập Số Dư Đầu Kỳ (Sổ Tài chính hợp nhất)';

export function OpeningBalanceDrawer({
  isOpen,
  onClose,
  onSuccess,
}: OpeningBalanceDrawerProps) {
  const [initialDate] = useState<string>(
    () => `${new Date().getFullYear()}-01-01` || getLocalDateString(),
  );
  const [effectiveDate, setEffectiveDate] = useState<string>(initialDate);

  const { lookups } = useVoucherLookups(isOpen);

  const {
    data: entries,
    isError,
    refetch,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ['finance', 'opening-balances'],
    queryFn: () => getOpeningBalances(),
    enabled: isOpen,
  });

  const rowsDirtyRef = useRef(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Form đã đóng (vd lưu xong) thì hộp hỏi lại không được sống sang lần mở sau
  if (!isOpen && confirmingDiscard) setConfirmingDiscard(false);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    rowsDirtyRef.current = dirty;
  }, []);

  // Mọi đường đóng (nút X, Hủy, Esc, bấm nền) đều đi qua đây
  const requestClose = () => {
    if (rowsDirtyRef.current || effectiveDate !== initialDate) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={requestClose} label={TITLE} width={1100}>
        <DrawerHeader compact title={TITLE} onClose={requestClose} />
        {isOpen && (
          // Chưa có số dư cũ (đang tải, lỗi, mất mạng) thì không dựng bảng: lưu từ bảng trống sẽ ghi đè toàn bộ số dư đã nhập
          !entries ? (
            <DrawerBody>
              <div className="pt-4">
                <TabState loading={!isError} error={isError} onRetry={() => refetch()} empty={false} emptyText="">
                  {null}
                </TabState>
              </div>
            </DrawerBody>
          ) : (
            <OpeningBalanceBody
              key={`opening-body-${dataUpdatedAt}`}
              initialEntries={entries}
              accounts={lookups.accounts}
              bankAccounts={lookups.bankAccounts}
              customers={lookups.customers}
              suppliers={lookups.suppliers}
              employees={lookups.employees}
              projects={lookups.projects}
              effectiveDate={effectiveDate}
              onChangeDate={setEffectiveDate}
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
