'use client';

import React from 'react';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { PAYROLL_GROUP_MAP, PAYROLL_ISSUE_MAP } from '@/config/finance-payroll';
import type { PayrollPreview } from '@/types';
import { cn, formatCurrency } from '@/utils';

const { th, td, num, head, body, row: rowClass, foot } = LEDGER_CLASS;

function RowsTable({ preview }: { preview: PayrollPreview }) {
  const { rows, totals } = preview;
  return (
    <LedgerTable caption="Các dòng lương đọc từ tệp" tableClassName="min-w-[48rem]">
      <thead className={head}>
        <tr>
          <th scope="col" className={th}>Dòng</th>
          <th scope="col" className={th}>Nhóm chi phí, bộ phận</th>
          <th scope="col" className={cn(th, 'text-right')}>Thu nhập</th>
          <th scope="col" className={cn(th, 'text-right')}>Công ty đóng</th>
          <th scope="col" className={cn(th, 'text-right')}>Khoản trừ</th>
          <th scope="col" className={cn(th, 'text-right')}>Thực lĩnh</th>
        </tr>
      </thead>
      <tbody className={body}>
        {rows.map((r) => (
          <tr key={r.rowNo} className={cn(rowClass, r.errors.length > 0 && 'bg-rose-50')}>
            <td className={cn(td, 'tabular-nums')}>{r.rowNo}</td>
            <td className={td}>
              <div className="font-medium text-slate-900">{r.group ? PAYROLL_GROUP_MAP[r.group] : 'Chưa rõ nhóm'}</div>
              <div className="text-xs text-slate-500">
                {[r.departmentName, r.projectCode && `Công trình ${r.projectCode}`].filter(Boolean).join(' · ')}
              </div>
              {r.errors.map((e, i) => (
                <div key={i} className="text-xs font-medium text-rose-700">
                  {e.message || PAYROLL_ISSUE_MAP[e.code] || 'Dòng này có lỗi.'}
                </div>
              ))}
            </td>
            <td className={cn(td, num)}>{formatCurrency(r.grossAmount)}</td>
            <td className={cn(td, num)}>{formatCurrency(r.employerAmount)}</td>
            <td className={cn(td, num)}>{formatCurrency(r.deductionAmount)}</td>
            <td className={cn(td, num)}>{formatCurrency(r.netAmount)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className={foot}>
        <tr>
          <th scope="row" colSpan={2} className={th}>Cộng</th>
          <td className={cn(td, num)}>{formatCurrency(totals.grossAmount)}</td>
          <td className={cn(td, num)}>{formatCurrency(totals.employerAmount)}</td>
          <td className={cn(td, num)}>{formatCurrency(totals.deductionAmount)}</td>
          <td className={cn(td, num)}>{formatCurrency(totals.netAmount)}</td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}

function LinesTable({ preview }: { preview: PayrollPreview }) {
  return (
    <LedgerTable caption="Định khoản sẽ ghi trên chứng từ" tableClassName="min-w-[36rem]">
      <thead className={head}>
        <tr>
          <th scope="col" className={th}>Diễn giải</th>
          <th scope="col" className={th}>Nợ</th>
          <th scope="col" className={th}>Có</th>
          <th scope="col" className={cn(th, 'text-right')}>Số tiền</th>
        </tr>
      </thead>
      <tbody className={body}>
        {preview.lines.map((l, i) => (
          <tr key={i} className={rowClass}>
            <td className={td}>
              <div className="text-slate-900">{l.description}</div>
              {l.projectCode && <div className="text-xs text-slate-500">{`Công trình ${l.projectCode}`}</div>}
            </td>
            <td className={cn(td, 'font-mono')}>{l.debitAccountCode}</td>
            <td className={cn(td, 'font-mono')}>{l.creditAccountCode}</td>
            <td className={cn(td, num)}>{formatCurrency(l.amount)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className={foot}>
        <tr>
          <th scope="row" colSpan={3} className={th}>Tổng chứng từ</th>
          <td className={cn(td, num)}>{formatCurrency(preview.totals.voucherAmount)}</td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}

export function PayrollPreviewTables({ preview }: { preview: PayrollPreview }) {
  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="font-heading text-sm font-semibold text-slate-800">Dòng lương</h3>
        <RowsTable preview={preview} />
      </section>
      {preview.lines.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-heading text-sm font-semibold text-slate-800">Định khoản</h3>
          <p className="text-xs text-slate-600">
            Chứng từ không ghi tên bộ phận. Chi phí: {formatCurrency(preview.totals.expenseAmount)}.
          </p>
          <LinesTable preview={preview} />
        </section>
      )}
    </div>
  );
}
