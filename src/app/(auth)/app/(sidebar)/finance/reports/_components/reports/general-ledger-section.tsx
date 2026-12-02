'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye } from 'lucide-react';
import { Alert } from '@/components';
import { Button, SearchField, Select, TabState, Tag } from '@/components-remake';
import { getGeneralLedgerReport } from '@/actions';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge } from '@/config/finance';
import type { Account, ReportViewMode } from '@/types';
import { cn, formatCurrency, getErrorMessage, includesSearchText } from '@/utils';
import { exportGeneralLedgerExcel } from '@/utils/finance/excel';

// Ngày GS, Số CT, TK, TK ĐƯ, Diễn giải (phần còn lại), PS Nợ, PS Có, Số dư, Hợp lệ thuế
const COLS = ['w-[8%]', 'w-[11%]', 'w-[6%]', 'w-[7%]', '', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[11%]'];

interface GeneralLedgerSectionProps {
  accounts: Account[];
  selectedAccountId?: number;
  fromDate: string;
  toDate: string;
  reportViewMode: ReportViewMode;
  refreshSignal?: number;
  onSelectAccountId: (accountId: number | undefined) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function GeneralLedgerSection({
  accounts,
  selectedAccountId,
  fromDate,
  toDate,
  reportViewMode,
  refreshSignal = 0,
  onSelectAccountId,
  onOpenVoucherDetail,
}: GeneralLedgerSectionProps) {
  const { th, td, num } = LEDGER_CLASS;
  const [search, setSearch] = useState('');

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'finance-general-ledger',
      selectedAccountId,
      fromDate,
      toDate,
      reportViewMode,
      refreshSignal,
    ],
    queryFn: () =>
      getGeneralLedgerReport({
        accountId: selectedAccountId,
        fromDate,
        toDate,
        reportViewMode,
      }),
  });

  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` })),
    [accounts],
  );

  const items = useMemo(() => {
    const raw = report?.items || [];
    if (!search.trim()) return raw;
    return raw.filter(
      (entry) =>
        includesSearchText(entry.voucherNo, search) ||
        includesSearchText(entry.description, search) ||
        includesSearchText(entry.contraAccountCode, search) ||
        includesSearchText(entry.partnerName, search),
    );
  }, [report, search]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-full md:w-80">
          <Select
            label="Tài khoản"
            value={selectedAccountId ? String(selectedAccountId) : ''}
            onChange={(v) => onSelectAccountId(v ? Number(v) : undefined)}
            options={accountOptions}
            clearLabel="Tất cả tài khoản"
            placeholder="Tất cả tài khoản"
            searchable
          />
        </div>
        <SearchField
          label="Tìm bút toán sổ cái"
          placeholder="Tìm số CT, TK đối ứng, diễn giải..."
          value={search}
          onChange={setSearch}
        />
        {report && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportGeneralLedgerExcel(report)}>
            Xuất Excel S03b-DN
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải Sổ cái S03b-DN">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu sổ cái S03b-DN trong kỳ."
      >
        {report && (
          <div className="space-y-3">
            <LedgerSummary
              className="md:grid-cols-4"
              items={[
                {
                  label: 'Đầu kỳ (Nợ / Có)',
                  value: `${formatCurrency(report.openingDebit)} / ${formatCurrency(report.openingCredit)}`,
                },
                {
                  label: 'Tổng phát sinh Nợ',
                  value: formatCurrency(report.periodDebit),
                  valueClassName: 'text-emerald-700',
                },
                {
                  label: 'Tổng phát sinh Có',
                  value: formatCurrency(report.periodCredit),
                  valueClassName: 'text-rose-700',
                },
                {
                  label: 'Cuối kỳ (Nợ / Có)',
                  value: `${formatCurrency(report.closingDebit)} / ${formatCurrency(report.closingCredit)}`,
                  className: 'border-primary/20 bg-primary/5',
                  labelClassName: 'font-semibold text-primary',
                  valueClassName: 'text-primary',
                },
              ]}
            />

            <LedgerTable caption="Sổ cái tài khoản S03b-DN" cols={COLS} tableClassName="min-w-[80rem]">
              <thead className={LEDGER_CLASS.head}>
                <tr>
                  <th scope="col" className={th}>Ngày GS</th>
                  <th scope="col" className={th}>Số CT</th>
                  <th scope="col" className={th}>TK</th>
                  <th scope="col" className={th}>TK ĐƯ</th>
                  <th scope="col" className={th}>Diễn giải &amp; Đối tượng</th>
                  <th scope="col" className={cn(th, 'text-right')}>PS Nợ</th>
                  <th scope="col" className={cn(th, 'text-right')}>PS Có</th>
                  <th scope="col" className={cn(th, 'text-right')}>Số dư lũy kế</th>
                  <th scope="col" className={cn(th, 'text-center')}>Tính hợp lệ thuế (B4)</th>
                </tr>
              </thead>
              <tbody className={LEDGER_CLASS.body}>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      Không có phát sinh ghi sổ cái S03b-DN trong kỳ.
                    </td>
                  </tr>
                ) : (
                  items.map((entry) => {
                    const deductibleMeta = getTaxDeductibleBadge(entry.isTaxDeductible);
                    return (
                      <tr key={entry.id} className={LEDGER_CLASS.row}>
                        <td className={cn(td, 'whitespace-nowrap font-mono')}>{entry.postingDate.slice(0, 10)}</td>
                        <td className={cn(td, 'whitespace-nowrap')}>
                          <button
                            type="button"
                            onClick={() => onOpenVoucherDetail(entry.voucherId)}
                            className="inline-flex cursor-pointer items-center gap-1 font-mono font-bold text-primary hover:underline"
                          >
                            <Eye size={12} />
                            {entry.voucherNo}
                          </button>
                        </td>
                        <td className={cn(td, 'font-mono font-bold text-slate-900')}>{entry.accountCode}</td>
                        <td className={td}>
                          <Tag>{entry.contraAccountCode}</Tag>
                        </td>
                        <td className={cn(td, 'max-w-xs')}>
                          <div className="line-clamp-2 font-medium text-slate-900">{entry.description}</div>
                          {(entry.partnerName || entry.projectName) && (
                            <div className="text-xs text-slate-500">
                              {entry.partnerName || ''}
                              {entry.partnerName && entry.projectCode ? ' • ' : ''}
                              {entry.projectCode || entry.projectName || ''}
                            </div>
                          )}
                        </td>
                        <td className={cn(td, num)}>
                          {entry.debitAmount > 0 ? formatCurrency(entry.debitAmount) : '-'}
                        </td>
                        <td className={cn(td, num)}>
                          {entry.creditAmount > 0 ? formatCurrency(entry.creditAmount) : '-'}
                        </td>
                        <td className={cn(td, num, 'font-bold text-slate-900')}>
                          {formatCurrency(entry.runningBalance)}
                        </td>
                        <td className={cn(td, 'text-center')}>
                          <Tag tone={FINANCE_BADGE_TONE_MAP[deductibleMeta.variant]}>
                            {deductibleMeta.shortLabel || deductibleMeta.label}
                          </Tag>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot className={LEDGER_CLASS.foot}>
                <tr>
                  <td colSpan={5} className={cn(th, 'text-right')}>
                    CỘNG PHÁT SINH TRONG KỲ ({items.length} DÒNG)
                  </td>
                  <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.periodDebit)}</td>
                  <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.periodCredit)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </LedgerTable>
          </div>
        )}
      </TabState>
    </div>
  );
}
