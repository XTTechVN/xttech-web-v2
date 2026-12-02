'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Alert } from '@/components';
import { Drawer, DrawerBody, DrawerHeader, TabState, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { getStatutoryIndicatorDrilldown } from '@/actions';
import { cn, formatCurrency, getErrorMessage } from '@/utils';
import { DRILLDOWN_SOURCE_KIND_LABELS } from './statutory-tax.constants';

export interface IndicatorDrilldownDrawerProps {
  isOpen: boolean;
  filingId: number | null;
  indicatorCode: string | null;
  indicatorLabel?: string;
  onClose: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function IndicatorDrilldownDrawer({
  isOpen,
  filingId,
  indicatorCode,
  indicatorLabel,
  onClose,
  onOpenVoucherDetail,
}: IndicatorDrilldownDrawerProps) {
  const { data: refs = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'statutory', 'drilldown', filingId, indicatorCode],
    queryFn: () =>
      getStatutoryIndicatorDrilldown(filingId as number, indicatorCode as string),
    enabled: isOpen && Boolean(filingId) && Boolean(indicatorCode),
  });
  const { th, td, num } = LEDGER_CLASS;

  const totalAmount = refs.reduce((sum, r) => sum + (r.amount || 0), 0);
  const title = `Truy vết Chỉ tiêu [${indicatorCode}]`;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title} width={880}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-3">
          {indicatorLabel && (
            <p className="text-sm text-slate-500 [overflow-wrap:anywhere]">{indicatorLabel}</p>
          )}

          <LedgerSummary
            className="grid-cols-1"
            items={[
              {
                label: `Tổng chứng từ / hóa đơn cấu thành chỉ tiêu [${indicatorCode}]`,
                value: `${formatCurrency(totalAmount)} (${refs.length} dòng)`,
                className: 'border-primary/20 bg-primary/5',
                valueClassName: 'text-primary',
              },
            ]}
          />

          {isError && (
            <Alert variant="danger" title="Không thể tải chi tiết truy vết">
              {getErrorMessage(error)}
            </Alert>
          )}

          <TabState
            loading={isLoading}
            error={isError}
            onRetry={() => refetch()}
            empty={refs.length === 0}
            emptyText="Không có chứng từ / hóa đơn nào phát sinh cho chỉ tiêu này trong kỳ."
          >
            <LedgerTable caption="Chứng từ và hóa đơn cấu thành chỉ tiêu" cols={['w-[13%]', 'w-[20%]', 'w-[13%]', '', 'w-[18%]', 'w-[8%]']} tableClassName="min-w-[44rem]">
              <thead className={LEDGER_CLASS.head}>
                <tr>
                  <th scope="col" className={th}>Nguồn</th>
                  <th scope="col" className={th}>Số chứng từ / HĐ</th>
                  <th scope="col" className={th}>Ngày</th>
                  <th scope="col" className={th}>Đối tác &amp; Diễn giải</th>
                  <th scope="col" className={cn(th, 'text-right')}>Số tiền (VNĐ)</th>
                  <th scope="col" className={cn(th, 'text-center')}>Mở</th>
                </tr>
              </thead>
              <tbody className={LEDGER_CLASS.body}>
                {refs.map((ref) => (
                  <tr key={`${ref.sourceKind}-${ref.id}`} className={LEDGER_CLASS.row}>
                    <td className={cn(td, 'whitespace-nowrap')}>
                      <Tag>{DRILLDOWN_SOURCE_KIND_LABELS[ref.sourceKind] || ref.sourceKind}</Tag>
                    </td>
                    <td className={cn(td, 'font-mono font-semibold text-slate-900')}>
                      {ref.documentNo}
                    </td>
                    <td className={cn(td, 'whitespace-nowrap text-slate-500')}>{ref.entryDate}</td>
                    <td className={td}>
                      {ref.partnerName && (
                        <div className="font-semibold text-slate-800">{ref.partnerName}</div>
                      )}
                      <div className="text-slate-600">{ref.description}</div>
                    </td>
                    <td className={cn(td, num, 'font-semibold text-primary')}>
                      {formatCurrency(ref.amount)}
                    </td>
                    <td className={cn(td, 'text-center')}>
                      {ref.voucherId ? (
                        <button
                          type="button"
                          onClick={() => onOpenVoucherDetail(ref.voucherId as number)}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-control bg-primary/10 px-2.5 text-xs font-medium text-primary active:bg-primary/20 md:hover:bg-primary/20"
                        >
                          <ExternalLink size={12} />
                          CT
                        </button>
                      ) : (
                        <span className="text-slate-300">---</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </LedgerTable>
          </TabState>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
