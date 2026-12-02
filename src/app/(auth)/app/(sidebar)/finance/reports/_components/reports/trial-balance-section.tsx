'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Download, ExternalLink } from 'lucide-react';
import { Alert, Switch } from '@/components';
import { Button, IconAction, SearchField, TabState, Tag } from '@/components-remake';
import { getTrialBalanceReport } from '@/actions';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { cn, formatCurrency, getErrorMessage, includesSearchText } from '@/utils';
import { exportTrialBalanceExcel } from '@/utils/finance/excel';

// Mã TK, Tên TK (phần còn lại), 6 cột số dư/phát sinh, Sổ cái
const COLS = ['w-[8%]', '', ...Array<string>(6).fill('w-[11.5%]'), 'w-[7%]'];

interface TrialBalanceSectionProps {
  fromDate: string;
  toDate: string;
  refreshSignal?: number;
  onDrillAccount: (accountId: number) => void;
}

export function TrialBalanceSection({
  fromDate,
  toDate,
  refreshSignal = 0,
  onDrillAccount,
}: TrialBalanceSectionProps) {
  const { th, td, num } = LEDGER_CLASS;
  const [includeZeroBalance, setIncludeZeroBalance] = useState(false);
  const [search, setSearch] = useState('');

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-trial-balance', fromDate, toDate, includeZeroBalance, refreshSignal],
    queryFn: () =>
      getTrialBalanceReport({
        fromDate,
        toDate,
        includeZeroBalance,
      }),
  });

  const rows = useMemo(() => {
    const raw = report?.rows || [];
    if (!search.trim()) return raw;
    return raw.filter(
      (r) =>
        includesSearchText(r.accountCode, search) || includesSearchText(r.accountName, search),
    );
  }, [report, search]);

  const isBalanced =
    report !== undefined &&
    report.totalOpeningDebit === report.totalOpeningCredit &&
    report.totalPeriodDebit === report.totalPeriodCredit &&
    report.totalClosingDebit === report.totalClosingCredit;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <SearchField
          label="Tìm tài khoản"
          placeholder="Tìm mã TK hoặc tên tài khoản..."
          value={search}
          onChange={setSearch}
        />
        <Switch label="Hiện TK không có phát sinh" checked={includeZeroBalance} onChange={(e) => setIncludeZeroBalance(e.target.checked)} />
        {report && (
          <span className="inline-flex items-center gap-1">
            {isBalanced ? (
              <CheckCircle2 size={14} className="text-green-700" />
            ) : (
              <AlertTriangle size={14} className="text-amber-700" />
            )}
            <Tag tone={isBalanced ? 'green' : 'amber'}>
              {isBalanced ? 'Cân đối Nợ = Có' : 'Cần kiểm tra cân đối Nợ/Có'}
            </Tag>
          </span>
        )}
        {report && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportTrialBalanceExcel(report)}>
            Xuất Excel CĐPS
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải Bảng cân đối phát sinh">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu cân đối phát sinh trong kỳ báo cáo."
      >
        {report && (
          <LedgerTable caption="Bảng cân đối phát sinh các tài khoản" cols={COLS} tableClassName="min-w-[84rem]">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th scope="col" className={th}>Mã TK</th>
                <th scope="col" className={th}>Tên tài khoản</th>
                <th scope="col" className={cn(th, 'text-right')}>Đầu kỳ Nợ</th>
                <th scope="col" className={cn(th, 'text-right')}>Đầu kỳ Có</th>
                <th scope="col" className={cn(th, 'text-right')}>Phát sinh Nợ</th>
                <th scope="col" className={cn(th, 'text-right')}>Phát sinh Có</th>
                <th scope="col" className={cn(th, 'text-right')}>Cuối kỳ Nợ</th>
                <th scope="col" className={cn(th, 'text-right')}>Cuối kỳ Có</th>
                <th scope="col" className={cn(th, 'text-right')}>Sổ cái</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    Không có tài khoản phát sinh trong kỳ báo cáo.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isParent = row.level <= 2 && row.accountCode.length <= 3;
                  return (
                    <tr
                      key={row.accountId}
                      className={cn(LEDGER_CLASS.row, isParent && 'bg-slate-50/70 font-semibold text-slate-900')}
                    >
                      <td
                        className={cn(td, 'whitespace-nowrap font-mono font-bold text-primary')}
                        style={{ paddingLeft: `${12 + Math.max(0, row.level - 1) * 14}px` }}
                      >
                        {row.accountCode}
                      </td>
                      <td className={cn(td, 'min-w-52')}>{row.accountName}</td>
                      <td className={cn(td, num)}>{formatCurrency(row.openingDebit)}</td>
                      <td className={cn(td, num)}>{formatCurrency(row.openingCredit)}</td>
                      <td className={cn(td, num)}>{formatCurrency(row.periodDebit)}</td>
                      <td className={cn(td, num)}>{formatCurrency(row.periodCredit)}</td>
                      <td className={cn(td, num, 'font-semibold')}>{formatCurrency(row.closingDebit)}</td>
                      <td className={cn(td, num, 'font-semibold')}>{formatCurrency(row.closingCredit)}</td>
                      <td className={cn(td, 'py-1 text-right')}>
                        <div className="flex justify-end">
                          <IconAction label="Mở Sổ cái S03b-DN" onClick={() => onDrillAccount(row.accountId)}>
                            <ExternalLink size={16} />
                          </IconAction>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className={LEDGER_CLASS.foot}>
              <tr>
                <td colSpan={2} className={cn(th, 'text-right')}>
                  TỔNG CỘNG PHÁT SINH &amp; SỐ DƯ ({rows.length} TK)
                </td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalOpeningDebit)}</td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalOpeningCredit)}</td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalPeriodDebit)}</td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalPeriodCredit)}</td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalClosingDebit)}</td>
                <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalClosingCredit)}</td>
                <td />
              </tr>
            </tfoot>
          </LedgerTable>
        )}
      </TabState>
    </div>
  );
}
