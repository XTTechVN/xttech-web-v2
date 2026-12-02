'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { Tabs, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, VAT_RATE_MAP } from '@/config/finance';
import type { TaxInvoice, VatLedgerReport } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { INVOICE_DEDUCTIBLE_BADGE_MAP } from './tax.constants';

// Ký hiệu / Số HĐ, Ngày, MST & Đối tác (phần còn lại), Chưa thuế, Thuế suất, Tiền thuế, Khấu trừ, Số CT
const COLS = ['w-[14%]', 'w-[9%]', '', 'w-[13%]', 'w-[8%]', 'w-[13%]', 'w-[9%]', 'w-[12%]'];

interface VatLedgerTableProps {
  ledgerView: 'input' | 'output';
  report: VatLedgerReport;
  onChangeView: (view: 'input' | 'output') => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function VatLedgerTable({
  ledgerView,
  report,
  onChangeView,
  onOpenVoucherDetail,
}: VatLedgerTableProps) {
  const { th, td, num } = LEDGER_CLASS;
  const rows: TaxInvoice[] =
    ledgerView === 'input' ? report.inputInvoices : report.outputInvoices;
  const totalTaxable =
    ledgerView === 'input' ? report.totalInputTaxable : report.totalOutputTaxable;
  const totalVat =
    ledgerView === 'input' ? report.totalInputVat : report.totalOutputVat;

  return (
    <div className="space-y-3">
      <Tabs
        label="Loại bảng kê GTGT"
        tabs={[
          { value: 'input', label: `Bảng kê Mua vào (${report.inputInvoices.length})` },
          { value: 'output', label: `Bảng kê Bán ra (${report.outputInvoices.length})` },
        ]}
        value={ledgerView}
        onChange={onChangeView}
        className="px-0"
      />

      <LedgerTable
        caption={ledgerView === 'input' ? 'Bảng kê hóa đơn mua vào' : 'Bảng kê hóa đơn bán ra'}
        cols={COLS}
        tableClassName="min-w-[68rem]"
      >
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th scope="col" className={th}>Ký hiệu / Số HĐ</th>
            <th scope="col" className={th}>Ngày HĐ</th>
            <th scope="col" className={th}>MST &amp; Đối tác</th>
            <th scope="col" className={cn(th, 'text-right')}>Giá trị chưa thuế</th>
            <th scope="col" className={cn(th, 'text-center')}>Thuế suất</th>
            <th scope="col" className={cn(th, 'text-right')}>Tiền thuế GTGT</th>
            <th scope="col" className={cn(th, 'text-center')}>Khấu trừ</th>
            <th scope="col" className={cn(th, 'text-center')}>Số CT</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">
                Không có hóa đơn trong kỳ này.
              </td>
            </tr>
          ) : (
            rows.map((inv) => {
              const deductibleMeta =
                INVOICE_DEDUCTIBLE_BADGE_MAP[inv.isTaxDeductible ? 'true' : 'false'];
              const vatMeta = VAT_RATE_MAP[inv.vatRate];
              return (
                <tr key={inv.id} className={LEDGER_CLASS.row}>
                  <td className={cn(td, 'whitespace-nowrap font-mono font-bold text-slate-900')}>
                    {inv.invoiceSeries}-{inv.invoiceNumber}
                  </td>
                  <td className={cn(td, 'whitespace-nowrap font-mono')}>
                    {inv.invoiceDate.slice(0, 10)}
                  </td>
                  <td className={td}>
                    <div className="font-medium text-slate-900">{inv.partnerName}</div>
                    <div className="font-mono text-xs text-slate-500">{inv.partnerTaxCode}</div>
                  </td>
                  <td className={cn(td, num)}>{formatCurrency(inv.taxableAmount)}</td>
                  <td className={cn(td, 'text-center')}>
                    <Tag tone={vatMeta ? FINANCE_BADGE_TONE_MAP[vatMeta.variant] : 'slate'}>
                      {vatMeta?.shortLabel || inv.vatRate}
                    </Tag>
                  </td>
                  <td className={cn(td, num, 'font-semibold')}>{formatCurrency(inv.vatAmount)}</td>
                  <td className={cn(td, 'text-center')}>
                    <Tag tone={FINANCE_BADGE_TONE_MAP[deductibleMeta.variant]}>{deductibleMeta.shortLabel}</Tag>
                  </td>
                  <td className={cn(td, 'text-center')}>
                    {inv.voucherId ? (
                      <button
                        type="button"
                        onClick={() => onOpenVoucherDetail(inv.voucherId!)}
                        className="inline-flex cursor-pointer items-center gap-1 font-mono text-primary hover:underline"
                      >
                        <Eye size={12} />
                        {inv.voucherNo || `#${inv.voucherId}`}
                      </button>
                    ) : (
                      '---'
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        <tfoot className={LEDGER_CLASS.foot}>
          <tr>
            <td colSpan={3} className={cn(th, 'text-right')}>
              TỔNG CỘNG BẢNG KÊ
            </td>
            <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalTaxable)}</td>
            <td />
            <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalVat)}</td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </LedgerTable>
    </div>
  );
}
