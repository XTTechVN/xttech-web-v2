'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Printer } from 'lucide-react';
import { getDebtConfirmation } from '@/actions';
import { Alert } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { DEBT_CONFIRMATION_ROW_KIND_LABELS } from '@/config/finance';
import { useCan } from '@/hooks';
import { useVoucherPrintOptions } from '@/hooks/finance/use-voucher-print-options';
import type { DebtConfirmationKind } from '@/types';
import { formatCurrency, getErrorMessage } from '@/utils';
import { cn } from '@/utils/cn';
import { formatDay, formatDebtBalance, printDebtConfirmation } from './debt-confirmation-print';

interface DebtConfirmationDrawerProps {
  kind: DebtConfirmationKind;
  partnerId: number;
  partnerName: string;
  onClose: () => void;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Ngày, Số chứng từ, Nội dung (phần còn lại), Tăng, Giảm, Số dư
const COLS = ['w-[12%]', 'w-[15%]', '', 'w-[15%]', 'w-[15%]', 'w-[17%]'];

const amountText = (value: number) => (value === 0 ? '-' : formatCurrency(value));

export function DebtConfirmationDrawer({ kind, partnerId, partnerName, onClose }: DebtConfirmationDrawerProps) {
  const { can } = useCan();
  const loadPrintOptions = useVoucherPrintOptions();
  const [fromDate, setFromDate] = useState(() => dayjs().startOf('year').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const invalidRange = fromDate > toDate;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'debt-confirmation', kind, partnerId, fromDate, toDate],
    queryFn: () => getDebtConfirmation({ kind, partnerId, fromDate, toDate }),
    enabled: !invalidRange && can('finance:read'),
  });

  const print = async () => {
    if (!data) return;
    const options = await loadPrintOptions();
    if (options) await printDebtConfirmation(data, options);
  };

  return (
    <Drawer isOpen onClose={onClose} label="Biên bản đối chiếu công nợ" width={900}>
      <DrawerHeader compact title={`Biên bản đối chiếu: ${partnerName}`} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-3">
          <p className="text-sm text-slate-600">
            Biên bản để gửi cho đối tác xác nhận số còn nợ. Mục “Nhận trong kỳ, chưa đủ hóa đơn” chỉ để theo dõi hóa đơn,
            không cộng thêm vào số dư.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            {/* Đang gõ dở thì giữ ngày hợp lệ gần nhất */}
            <DateTimeField label="Từ ngày" value={fromDate} onChange={(value) => value && setFromDate(value)} className="w-40" />
            <DateTimeField label="Đến ngày" value={toDate} onChange={(value) => value && setToDate(value)} className="w-40" />
          </div>

          {invalidRange && <Alert variant="danger" title="Từ ngày phải trước hoặc bằng đến ngày" />}
          {isError && (
            <Alert variant="danger" title="Không thể tải biên bản đối chiếu">
              {getErrorMessage(error)}
            </Alert>
          )}

          {!invalidRange && (
            <TabState
              loading={isLoading}
              error={isError && !data}
              onRetry={() => void refetch()}
              empty={!data}
              emptyText="Chưa có dữ liệu đối chiếu."
            >
              {data && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag>{`Đầu kỳ: ${formatDebtBalance(data.openingBalance, kind)}`}</Tag>
                    <Tag tone="teal">{`Cuối kỳ: ${formatDebtBalance(data.closingBalance, kind)}`}</Tag>
                    {data.unbilledAmount !== 0 && (
                      <Tag>{`Nhận trong kỳ, chưa đủ hóa đơn: ${formatCurrency(data.unbilledAmount)}`}</Tag>
                    )}
                  </div>
                  <LedgerTable caption="Phát sinh công nợ trong kỳ" cols={COLS} tableClassName="min-w-[50rem]">
                    <thead className={LEDGER_CLASS.head}>
                      <tr>
                        <th className={LEDGER_CLASS.th}>Ngày</th>
                        <th className={LEDGER_CLASS.th}>Số chứng từ</th>
                        <th className={LEDGER_CLASS.th}>Nội dung</th>
                        <th className={NUM_TH}>Tăng</th>
                        <th className={NUM_TH}>Giảm</th>
                        <th className={NUM_TH}>Số dư</th>
                      </tr>
                    </thead>
                    <tbody className={LEDGER_CLASS.body}>
                      {data.rows.length === 0 && (
                        <tr className={LEDGER_CLASS.row}>
                          <td colSpan={6} className={cn(LEDGER_CLASS.td, 'text-center text-slate-500')}>
                            Không có phát sinh trong kỳ
                          </td>
                        </tr>
                      )}
                      {data.rows.map((row, index) => (
                        <tr key={`${row.documentNo}-${index}`} className={LEDGER_CLASS.row}>
                          <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap font-mono')}>{formatDay(row.postingDate)}</td>
                          <td className={cn(LEDGER_CLASS.td, 'font-mono [overflow-wrap:anywhere]')}>{row.documentNo}</td>
                          <td className={LEDGER_CLASS.td}>
                            <div>{row.description}</div>
                            <div className="text-xs text-slate-500">
                              {DEBT_CONFIRMATION_ROW_KIND_LABELS[row.kind]}
                              {row.isUnbilled ? ' • Chưa đủ hóa đơn' : ''}
                            </div>
                          </td>
                          <td className={NUM_TD}>{amountText(row.increaseAmount)}</td>
                          <td className={NUM_TD}>{amountText(row.decreaseAmount)}</td>
                          <td className={cn(NUM_TD, 'font-semibold')}>{formatDebtBalance(row.balance, kind)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className={LEDGER_CLASS.foot}>
                      <tr>
                        <td colSpan={3} className={cn(LEDGER_CLASS.th, 'text-right')}>Cộng phát sinh</td>
                        <td className={NUM_TH}>{formatCurrency(data.totalIncrease)}</td>
                        <td className={NUM_TH}>{formatCurrency(data.totalDecrease)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </LedgerTable>
                </div>
              )}
            </TabState>
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end">
          <Button icon={<Printer size={16} />} disabled={!data || invalidRange} onClick={() => void print()}>
            In / lưu PDF
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
