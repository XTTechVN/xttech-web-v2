'use client';

import React from 'react';
import { Tag, TabState } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge } from '@/config/finance';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { GeneralLedgerReport } from '@/types';

export interface BankLedgerTableProps {
  report?: GeneralLedgerReport;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const EMPTY_TEXT = 'Chưa có bút toán ngân hàng đã ghi sổ trong kỳ.';
// Ngày, Số CT, Diễn giải (phần còn lại), TK ĐƯ, Thu, Chi, Số dư, Thuế
const COLS = ['w-[9%]', 'w-[11%]', '', 'w-[9%]', 'w-[13%]', 'w-[13%]', 'w-[13%]', 'w-[10%]'];

export function BankLedgerTable({
  report,
  isLoading,
  isError,
  onRetry,
  onOpenVoucherDetail,
}: BankLedgerTableProps) {
  const { th, td, num } = LEDGER_CLASS;

  return (
    <TabState
      loading={isLoading}
      error={isError && !report}
      onRetry={onRetry}
      empty={!report}
      emptyText={EMPTY_TEXT}
    >
      {report && (
        <LedgerTable caption="Sổ tiền gửi ngân hàng" cols={COLS} tableClassName="min-w-[72rem]">
          <thead className={LEDGER_CLASS.head}>
            <tr>
              <th scope="col" className={th}>Ngày ghi sổ</th>
              <th scope="col" className={th}>Số CT</th>
              <th scope="col" className={th}>Diễn giải / Đối tượng</th>
              <th scope="col" className={cn(th, 'text-center')}>TK ĐƯ</th>
              <th scope="col" className={cn(th, 'text-right')}>Thu vào (Nợ)</th>
              <th scope="col" className={cn(th, 'text-right')}>Chi ra (Có)</th>
              <th scope="col" className={cn(th, 'text-right')}>Số dư lũy kế</th>
              <th scope="col" className={cn(th, 'text-center')}>Thuế (B4)</th>
            </tr>
          </thead>
          <tbody className={LEDGER_CLASS.body}>
            {report.items.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  {EMPTY_TEXT}
                </td>
              </tr>
            ) : (
              report.items.map((item) => {
                const taxBadge = getTaxDeductibleBadge(item.isTaxDeductible);
                return (
                  <tr
                    key={item.id}
                    onClick={() => onOpenVoucherDetail(item.voucherId)}
                    className={cn(LEDGER_CLASS.row, 'cursor-pointer')}
                  >
                    <td className={cn(td, 'whitespace-nowrap')}>{item.postingDate}</td>
                    <td className={cn(td, 'whitespace-nowrap')}>
                      {/* Nút để mở chi tiết bằng bàn phím; click nổi lên dòng */}
                      <button type="button" className="cursor-pointer font-mono font-bold text-slate-900">
                        {item.voucherNo}
                      </button>
                    </td>
                    <td className={cn(td, 'max-w-64')}>
                      <div className="truncate font-medium text-slate-800" title={item.description}>
                        {item.description}
                      </div>
                      {item.partnerName && (
                        <div className="truncate text-xs text-slate-500">{item.partnerName}</div>
                      )}
                    </td>
                    <td className={cn(td, 'text-center font-mono text-slate-700')}>
                      {item.contraAccountCode}
                    </td>
                    <td className={cn(td, num, 'font-semibold text-emerald-700')}>
                      {item.debitAmount > 0 ? formatCurrency(item.debitAmount) : '-'}
                    </td>
                    <td className={cn(td, num, 'font-semibold text-rose-600')}>
                      {item.creditAmount > 0 ? formatCurrency(item.creditAmount) : '-'}
                    </td>
                    <td className={cn(td, num, 'font-bold text-slate-900')}>
                      {formatCurrency(item.runningBalance)}
                    </td>
                    <td className={cn(td, 'text-center')}>
                      <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>
                        {taxBadge.shortLabel || taxBadge.label}
                      </Tag>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot className={LEDGER_CLASS.foot}>
            <tr>
              <td colSpan={4} className={cn(th, 'text-right')}>
                CỘNG PHÁT SINH &amp; DƯ CUỐI KỲ:
              </td>
              <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.periodDebit)}</td>
              <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.periodCredit)}</td>
              <td className={cn(th, num, 'font-bold')}>
                {formatCurrency(report.closingDebit - report.closingCredit)}
              </td>
              <td />
            </tr>
          </tfoot>
        </LedgerTable>
      )}
    </TabState>
  );
}
