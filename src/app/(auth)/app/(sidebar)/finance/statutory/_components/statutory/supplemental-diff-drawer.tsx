'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components';
import { Drawer, DrawerBody, DrawerHeader, TabState, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { getSupplementalFilingDiff } from '@/actions';
import { cn, formatCurrency, getErrorMessage } from '@/utils';

export interface SupplementalDiffDrawerProps {
  isOpen: boolean;
  filingId: number | null;
  onClose: () => void;
}

export function SupplementalDiffDrawer({
  isOpen,
  filingId,
  onClose,
}: SupplementalDiffDrawerProps) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'statutory', 'supplemental-diff', filingId],
    queryFn: () => getSupplementalFilingDiff(filingId as number),
    enabled: isOpen && Boolean(filingId),
  });
  const { th, td, num } = LEDGER_CLASS;
  const title = `Bảng Giải trình Khai bổ sung (Mẫu 01/KHBS)${
    data ? ` — ${data.formCode} (Lần ${data.supplementalSeq})` : ''
  }`;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Bảng Giải trình Khai bổ sung (Mẫu 01/KHBS)" width={880}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-4 pt-4">
          {isError && (
            <Alert variant="danger" title="Không thể tải bảng chênh lệch khai bổ sung">
              {getErrorMessage(error)}
            </Alert>
          )}

          <TabState
            loading={isLoading || (isOpen && !data && !isError)}
            error={isError && !data}
            onRetry={() => refetch()}
            empty={false}
            emptyText=""
          >
            {data && (
              <>
                <div className="flex flex-wrap items-center gap-2 rounded-block border border-primary/20 bg-primary/5 p-3 text-sm">
                  <Tag tone="teal">{data.formCode}</Tag>
                  <Tag tone="amber">{`Bổ sung lần ${data.supplementalSeq}`}</Tag>
                  <span className="text-slate-600">
                    Đối chiếu với tờ khai gốc #{data.parentFilingId}
                  </span>
                </div>

                <LedgerTable caption="Chênh lệch giữa tờ khai bổ sung và tờ khai gốc" tableClassName="min-w-2xl">
                  <thead className={LEDGER_CLASS.head}>
                    <tr>
                      <th scope="col" className={cn(th, 'w-24')}>Mã CT</th>
                      <th scope="col" className={th}>Chỉ tiêu</th>
                      <th scope="col" className={cn(th, 'w-36 text-right')}>Đã kê khai</th>
                      <th scope="col" className={cn(th, 'w-36 text-right')}>Điều chỉnh</th>
                      <th scope="col" className={cn(th, 'w-36 text-right')}>Chênh lệch (Tăng/Giảm)</th>
                    </tr>
                  </thead>
                  <tbody className={LEDGER_CLASS.body}>
                    {data.items.map((item) => (
                      <tr key={item.code} className={LEDGER_CLASS.row}>
                        <td className={cn(td, 'font-mono font-bold text-primary')}>[{item.code}]</td>
                        <td className={td}>
                          <div className="font-medium text-slate-900">{item.label}</div>
                          {item.note && (
                            <div className="mt-0.5 text-xs text-slate-500">{item.note}</div>
                          )}
                        </td>
                        <td className={cn(td, num)}>{formatCurrency(item.declaredValue)}</td>
                        <td className={cn(td, num, 'font-semibold text-slate-900')}>
                          {formatCurrency(item.adjustedValue)}
                        </td>
                        <td
                          className={cn(
                            td,
                            num,
                            'font-bold',
                            item.difference > 0
                              ? 'text-rose-700'
                              : item.difference < 0
                                ? 'text-emerald-700'
                                : 'text-slate-400',
                          )}
                        >
                          {item.difference > 0 ? '+' : ''}
                          {formatCurrency(item.difference)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </LedgerTable>
              </>
            )}
          </TabState>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
