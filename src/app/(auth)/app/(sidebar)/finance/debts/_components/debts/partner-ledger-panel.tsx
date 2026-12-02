'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, X } from 'lucide-react';
import { Alert } from '@/components';
import { IconAction, TabState, Tag } from '@/components-remake';
import { getGeneralLedgerReport } from '@/actions';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { ArApAgingItem } from '@/types';
import { formatCurrency, getErrorMessage } from '@/utils';
import { cn } from '@/utils/cn';

interface PartnerLedgerPanelProps {
  partner: ArApAgingItem;
  kind: 'receivable' | 'payable';
  asOfDate: string;
  onClose: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Ngày ghi sổ, Số chứng từ, TK đối ứng, Diễn giải (phần còn lại), Phát sinh Nợ, Phát sinh Có, Lũy kế
const COLS = ['w-[10%]', 'w-[13%]', 'w-[10%]', '', 'w-[14%]', 'w-[14%]', 'w-[14%]'];

export function PartnerLedgerPanel({
  partner,
  kind,
  asOfDate,
  onClose,
  onOpenVoucherDetail,
}: PartnerLedgerPanelProps) {
  const fromDate = `${asOfDate.slice(0, 4)}-01-01`;
  const accountCode =
    partner.partnerType === 'employee'
      ? '141'
      : kind === 'receivable'
        ? '131'
        : '331';

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'finance-partner-ledger',
      accountCode,
      partner.partnerType,
      partner.partnerId,
      partner.employeeId ?? null,
      fromDate,
      asOfDate,
    ],
    queryFn: () =>
      getGeneralLedgerReport({
        accountCode,
        fromDate,
        toDate: asOfDate,
        reportViewMode: 'all',
        partnerType: partner.partnerType,
        customerId: partner.partnerType === 'customer' ? partner.partnerId : undefined,
        supplierId: partner.partnerType === 'supplier' ? partner.partnerId : undefined,
        employeeId:
          partner.partnerType === 'employee' ? (partner.employeeId ?? undefined) : undefined,
      }),
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 rounded-block border border-primary/20 bg-primary/5 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen size={16} className="shrink-0 text-primary" />
          <div className="min-w-0">
            <h4 className="truncate text-sm font-bold text-primary">
              Sổ chi tiết TK {accountCode} — {partner.partnerName}
            </h4>
            <p className="text-xs text-slate-600">
              Từ đầu năm đến {asOfDate} • Mã đối tượng: {partner.partnerCode || `#${partner.partnerId}`}
            </p>
          </div>
        </div>
        <IconAction label="Đóng sổ chi tiết" onClick={onClose}>
          <X size={16} />
        </IconAction>
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải sổ chi tiết công nợ">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report || report.items.length === 0}
        emptyText="Chưa có phát sinh ghi sổ chi tiết trong kỳ cho đối tượng này."
      >
        {report && (
          <LedgerTable caption={`Sổ chi tiết tài khoản ${accountCode}`} cols={COLS} tableClassName="min-w-[64rem]">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th className={LEDGER_CLASS.th}>Ngày ghi sổ</th>
                <th className={LEDGER_CLASS.th}>Số chứng từ</th>
                <th className={LEDGER_CLASS.th}>TK đối ứng</th>
                <th className={LEDGER_CLASS.th}>Diễn giải</th>
                <th className={NUM_TH}>Phát sinh Nợ</th>
                <th className={NUM_TH}>Phát sinh Có</th>
                <th className={NUM_TH}>Lũy kế</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {report.items.map((entry) => (
                <tr key={entry.id} className={LEDGER_CLASS.row}>
                  <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap font-mono')}>{entry.postingDate.slice(0, 10)}</td>
                  <td className={LEDGER_CLASS.td}>
                    <button
                      type="button"
                      onClick={() => onOpenVoucherDetail(entry.voucherId)}
                      className="min-h-11 cursor-pointer whitespace-nowrap font-mono font-semibold text-primary hover:underline lg:min-h-0"
                    >
                      {entry.voucherNo}
                    </button>
                  </td>
                  <td className={LEDGER_CLASS.td}>
                    <Tag>{entry.contraAccountCode}</Tag>
                  </td>
                  <td className={cn(LEDGER_CLASS.td, 'max-w-sm truncate')}>{entry.description}</td>
                  <td className={NUM_TD}>{entry.debitAmount > 0 ? formatCurrency(entry.debitAmount) : '-'}</td>
                  <td className={NUM_TD}>{entry.creditAmount > 0 ? formatCurrency(entry.creditAmount) : '-'}</td>
                  <td className={cn(NUM_TD, 'font-semibold text-slate-900')}>{formatCurrency(entry.runningBalance)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className={LEDGER_CLASS.foot}>
              <tr>
                <td colSpan={4} className={cn(LEDGER_CLASS.th, 'text-right')}>
                  Cộng phát sinh &amp; Dư cuối kỳ
                </td>
                <td className={NUM_TH}>{formatCurrency(report.periodDebit)}</td>
                <td className={NUM_TH}>{formatCurrency(report.periodCredit)}</td>
                <td className={NUM_TH}>{formatCurrency(report.closingDebit - report.closingCredit)}</td>
              </tr>
            </tfoot>
          </LedgerTable>
        )}
      </TabState>
    </div>
  );
}
