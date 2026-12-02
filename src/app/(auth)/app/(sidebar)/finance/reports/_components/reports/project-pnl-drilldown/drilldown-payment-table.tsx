'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { PAYMENT_METHOD_MAP, TRANSACTION_TYPE_MAP } from '@/config/quotation-contract';
import type { ProjectPnlDrilldownItem } from '@/types';
import { cn, formatCurrency } from '@/utils';

// Ngày thu, Mã GD, Mã HĐ, Loại GD / PTTT, Tham chiếu & ghi chú (phần còn lại), Số tiền
const COLS = ['w-[12%]', 'w-[14%]', 'w-[14%]', 'w-[16%]', '', 'w-[16%]'];

interface DrilldownPaymentTableProps {
  items: ProjectPnlDrilldownItem[];
  filteredTotal: number;
  overallTotal: number;
  hasSearch: boolean;
}

export function DrilldownPaymentTable({
  items,
  filteredTotal,
  overallTotal,
  hasSearch,
}: DrilldownPaymentTableProps) {
  const { th, td, num } = LEDGER_CLASS;

  return (
    <LedgerTable caption="Giao dịch thu tiền gắn công trình" cols={COLS} tableClassName="min-w-[56rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Ngày thu</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Mã GD</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Mã HĐ</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Loại GD / PTTT</th>
          <th scope="col" className={th}>Tham chiếu NH &amp; Ghi chú</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap text-right')}>Số tiền (VNĐ)</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {items.length === 0 ? (
          <tr>
            <td colSpan={6} className="p-8 text-center text-slate-500">
              Không có giao dịch thanh toán phù hợp.
            </td>
          </tr>
        ) : (
          items.map((item) => {
            const txTypeLabel = item.transactionType
              ? TRANSACTION_TYPE_MAP[item.transactionType] || item.transactionType
              : 'Thu tiền';
            const methodLabel = item.paymentMethod
              ? PAYMENT_METHOD_MAP[item.paymentMethod] || item.paymentMethod
              : null;
            const isNegative = item.amount < 0;
            return (
              <tr key={item.id} className={LEDGER_CLASS.row}>
                <td className={cn(td, 'whitespace-nowrap font-mono')}>{item.entryDate.slice(0, 10)}</td>
                <td className={cn(td, 'whitespace-nowrap font-mono font-bold text-slate-900')}>
                  {item.documentNo}
                </td>
                <td className={cn(td, 'whitespace-nowrap')}>
                  {item.contractCode ? (
                    <Tag tone="teal">{item.contractCode}</Tag>
                  ) : (
                    <span className="text-slate-400">Chưa gán HĐ</span>
                  )}
                </td>
                <td className={cn(td, 'whitespace-nowrap')}>
                  <Tag tone={isNegative ? 'red' : 'green'}>{txTypeLabel}</Tag>
                  {methodLabel && <div className="mt-0.5 text-xs text-slate-500">{methodLabel}</div>}
                </td>
                <td className={cn(td, 'max-w-xs')}>
                  <div className="line-clamp-2 font-medium text-slate-900">{item.description}</div>
                  {item.bankReference && (
                    <div className="mt-0.5 font-mono text-xs text-slate-500">Ref: {item.bankReference}</div>
                  )}
                </td>
                <td className={cn(td, num, 'font-bold', isNegative ? 'text-rose-700' : 'text-emerald-700')}>
                  {formatCurrency(item.amount)}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td colSpan={5} className={cn(th, 'text-right')}>
            {hasSearch
              ? `TỔNG THEO BỘ LỌC (${items.length} GD — Tổng gốc ${formatCurrency(overallTotal)})`
              : `TỔNG TIỀN ĐÃ THU (${items.length} giao dịch)`}
          </td>
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(filteredTotal)}</td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
