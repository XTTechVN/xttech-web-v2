'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState } from '@/components-remake';
import { getVoucher } from '@/actions/finance';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { VoucherDetail } from '@/types';
import { VoucherDetailActions } from './voucher-detail-actions';
import { VoucherDetailBody } from './voucher-detail-body';

const TITLE = 'Chi tiết chứng từ kế toán';

export interface VoucherDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voucherId: number | null;
  onEdit?: (voucher: VoucherDetail) => void;
  onVoid?: (voucher: VoucherDetail) => void;
  onSuccess?: (voucher: VoucherDetail) => void;
}

export function VoucherDetailDrawer({
  isOpen,
  onClose,
  voucherId,
  onEdit,
  onVoid,
  onSuccess,
}: VoucherDetailDrawerProps) {
  const queryClient = useQueryClient();
  const [actionLoading, setActionLoading] = useState(false);

  const { data: voucher, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'voucher', voucherId],
    queryFn: () => getVoucher(voucherId as number),
    enabled: isOpen && Boolean(voucherId),
  });

  const runAction = async (
    fn: (id: number) => Promise<VoucherDetail>,
    successMsg: string,
  ) => {
    if (!voucher) return;
    setActionLoading(true);
    try {
      const updated = await fn(voucher.id);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(successMsg);
      onSuccess?.(updated);
    } catch (err) {
      showErrorToast(err, 'Thao tác chứng từ thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      label={voucher ? `${TITLE} ${voucher.voucherNo}` : TITLE}
      width={960}
    >
      <DrawerHeader compact title={voucher ? voucher.voucherNo : TITLE} onClose={onClose} />
      <DrawerBody>
        <div className="pt-4">
          <TabState
            loading={isLoading || (!voucher && !isError)}
            error={isError && !voucher}
            onRetry={() => refetch()}
            empty={false}
            emptyText=""
          >
            {voucher && <VoucherDetailBody voucher={voucher} />}
          </TabState>
        </div>
      </DrawerBody>
      {voucher && (
        <DrawerFooter>
          <VoucherDetailActions
            voucher={voucher}
            actionLoading={actionLoading}
            onRunAction={runAction}
            onClose={onClose}
            onEdit={onEdit}
            onVoid={onVoid}
          />
        </DrawerFooter>
      )}
    </Drawer>
  );
}
