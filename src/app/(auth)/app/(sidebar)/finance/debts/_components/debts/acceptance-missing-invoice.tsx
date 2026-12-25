'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileWarning } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerHeader, TabState } from '@/components-remake';
import { getVouchers } from '@/actions';
import { useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { AcceptanceVoucherRow } from './acceptance-voucher-row';

/** Chứng từ doanh thu nghiệm thu chưa có hóa đơn đầu ra trỏ tới */
export function AcceptanceMissingInvoice({ refreshSignal }: { refreshSignal: number }) {
  const { can } = useCan();
  const { openEditVoucher, openVoucherDetail, refreshAll } = useFinanceShell();
  const [isOpen, setIsOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'vouchers', 'acceptance-missing-invoice', refreshSignal],
    queryFn: () => getVouchers({ missingInvoice: true, sourceType: 'project_acceptance', limit: 100 }),
    enabled: can('finance:read'),
  });

  const vouchers = data?.items || [];
  const total = data?.meta?.total ?? vouchers.length;
  if (total === 0 && !isOpen && !isError) return null;

  // Đóng drawer này trước để trình sửa / chi tiết chứng từ không nằm chồng
  const closeThen = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <>
      <Button variant="outline" icon={<FileWarning size={16} />} badge={total} onClick={() => setIsOpen(true)}>
        Nghiệm thu chưa gắn hóa đơn
      </Button>
      <Drawer isOpen={isOpen} onClose={() => setIsOpen(false)} label="Chứng từ nghiệm thu chưa gắn hóa đơn" width={576}>
        <DrawerHeader
          title="Nghiệm thu chưa gắn hóa đơn"
          description="Nhập hóa đơn đầu ra cùng tháng, nếu không tờ khai GTGT sẽ không duyệt được."
          onClose={() => setIsOpen(false)}
        />
        <DrawerBody>
          <TabState
            loading={isLoading}
            error={isError}
            onRetry={() => refetch()}
            empty={vouchers.length === 0}
            emptyText="Mọi chứng từ nghiệm thu đã có hóa đơn."
          >
            <ul className="space-y-2">
              {vouchers.map((voucher) => (
                <AcceptanceVoucherRow
                  key={voucher.id}
                  voucher={voucher}
                  onOpen={closeThen(() => openVoucherDetail(voucher.id))}
                  onEdit={closeThen(() => openEditVoucher(voucher))}
                  onAttached={refreshAll}
                />
              ))}
            </ul>
            {total > vouchers.length && (
              <p className="pt-2 text-xs text-slate-500">{`Đang hiện ${vouchers.length}/${total} chứng từ mới nhất.`}</p>
            )}
          </TabState>
        </DrawerBody>
      </Drawer>
    </>
  );
}
