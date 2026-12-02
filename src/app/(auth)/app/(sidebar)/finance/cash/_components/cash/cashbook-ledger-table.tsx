'use client';

import React from 'react';
import { Tag, TabState } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge } from '@/config/finance';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { CashbookReport } from '@/types';

export interface CashbookLedgerTableProps {
  report?: CashbookReport;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const EMPTY_TEXT = 'Không có phát sinh đã ghi sổ trong khoảng thời gian đã chọn.';
// Ngày, Số CT, Diễn giải (phần còn lại), TK đối ứng, Thu, Chi, Tồn quỹ, Hóa đơn & thuế
const COLS = ['w-[8%]', 'w-[11%]', '', 'w-[11%]', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[12%]'];

export function CashbookLedgerTable({
  report,
  isLoading,
  isError,
  onRetry,
  onOpenVoucherDetail,
}: CashbookLedgerTableProps) {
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
        <LedgerTable
          caption="Sổ quỹ tiền mặt S07-DN, tài khoản 1111"
          cols={COLS}
          tableClassName="min-w-[72rem]"
        >
          <thead className={LEDGER_CLASS.head}>
            <tr>
              <th scope="col" className={th}>Ngày CT</th>
              <th scope="col" className={th}>Số CT</th>
              <th scope="col" className={th}>Đối tượng / Diễn giải</th>
              <th scope="col" className={th}>TK đối ứng</th>
              <th scope="col" className={cn(th, 'text-right')}>Thu (VNĐ)</th>
              <th scope="col" className={cn(th, 'text-right')}>Chi (VNĐ)</th>
              <th scope="col" className={cn(th, 'text-right')}>Tồn quỹ (VNĐ)</th>
              <th scope="col" className={cn(th, 'text-center')}>Hóa đơn &amp; Hợp lệ thuế (B4)</th>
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
                    <td className={cn(td, 'whitespace-nowrap')}>{item.voucherDate}</td>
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
                    <td className={cn(td, 'whitespace-nowrap')}>
                      <span className="font-mono font-semibold text-slate-700">
                        {item.contraAccountCode || '---'}
                      </span>
                      {item.contraAccountName && (
                        <div className="max-w-36 truncate text-xs text-slate-500">
                          {item.contraAccountName}
                        </div>
                      )}
                    </td>
                    <td className={cn(td, num, 'font-semibold text-emerald-700')}>
                      {item.receiptAmount > 0 ? formatCurrency(item.receiptAmount) : '-'}
                    </td>
                    <td className={cn(td, num, 'font-semibold text-rose-600')}>
                      {item.paymentAmount > 0 ? formatCurrency(item.paymentAmount) : '-'}
                    </td>
                    <td className={cn(td, num, 'font-bold text-slate-900')}>
                      {formatCurrency(item.runningBalance)}
                    </td>
                    <td className={cn(td, 'text-center')}>
                      <div className="inline-flex flex-wrap items-center justify-center gap-1">
                        <Tag tone={item.hasValidInvoice ? 'blue' : 'slate'}>
                          {item.hasValidInvoice ? 'Hóa đơn GTGT' : 'Không HĐ'}
                        </Tag>
                        <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>
                          {taxBadge.shortLabel || taxBadge.label}
                        </Tag>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot className={LEDGER_CLASS.foot}>
            <tr>
              <td colSpan={4} className={cn(th, 'text-right')}>
                CỘNG PHÁT SINH &amp; TỒN CUỐI KỲ (TK 1111):
              </td>
              <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalReceipt)}</td>
              <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalPayment)}</td>
              <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.closingBalance)}</td>
              <td />
            </tr>
          </tfoot>
        </LedgerTable>
      )}
    </TabState>
  );
}
