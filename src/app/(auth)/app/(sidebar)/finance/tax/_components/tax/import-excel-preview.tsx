'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Alert } from '@/components';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type {
  TaxInvoiceExcelImportResponse,
  TaxInvoiceExcelRowAction,
} from '@/types';
import { cn, formatCurrency } from '@/utils';

interface ImportExcelPreviewProps {
  preview: TaxInvoiceExcelImportResponse;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const ACTION_BADGE_MAP: Record<
  TaxInvoiceExcelRowAction,
  { label: string; variant: 'success' | 'warning' | 'default' | 'danger' }
> = {
  create: { label: 'Thêm mới', variant: 'success' },
  update_status: { label: 'Cập nhật TT', variant: 'warning' },
  duplicate: { label: 'Trùng (bỏ qua)', variant: 'default' },
  error: { label: 'Lỗi đọc', variant: 'danger' },
};

export function ImportExcelPreview({
  preview,
  onOpenVoucherDetail,
}: ImportExcelPreviewProps) {
  const { th, td, num } = LEDGER_CLASS;

  return (
    <div className="space-y-3">
      <LedgerSummary
        className="md:grid-cols-4"
        items={[
          { label: 'Tổng dòng đọc', value: String(preview.totalRows) },
          {
            label: 'Thêm mới',
            value: String(preview.createCount),
            className: 'border-emerald-200 bg-emerald-50',
            labelClassName: 'text-emerald-700',
            valueClassName: 'text-emerald-700',
          },
          {
            label: 'Cập nhật trạng thái',
            value: String(preview.updateStatusCount),
            className: 'border-amber-200 bg-amber-50',
            labelClassName: 'text-amber-700',
            valueClassName: 'text-amber-700',
          },
          { label: 'Trùng / Lỗi', value: `${preview.duplicateCount} / ${preview.errorCount}` },
        ]}
      />

      {preview.postedVoucherWarnings.length > 0 && (
        <Alert
          variant="warning"
          title="Cảnh báo hóa đơn đã gắn chứng từ ghi sổ bị thay đổi trạng thái"
          icon={<AlertTriangle size={16} />}
        >
          <ul className="mt-1 space-y-1 text-xs">
            {preview.postedVoucherWarnings.map((w) => (
              <li key={`${w.invoiceId}-${w.voucherId}`} className="flex flex-wrap items-center gap-1.5">
                <span>{w.message}</span>
                <button
                  type="button"
                  onClick={() => onOpenVoucherDetail(w.voucherId)}
                  className="cursor-pointer font-mono font-semibold text-primary underline"
                >
                  Xem {w.voucherNo}
                </button>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <LedgerTable caption="Xem trước danh sách hóa đơn đọc từ file Excel" cols={['w-[14%]', 'w-[22%]', 'w-[14%]', '', 'w-[18%]']} tableClassName="min-w-[44rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th scope="col" className={th}>Xử lý</th>
            <th scope="col" className={th}>Ký hiệu / Số HĐ</th>
            <th scope="col" className={th}>Ngày</th>
            <th scope="col" className={th}>MST &amp; Đối tác</th>
            <th scope="col" className={cn(th, 'text-right')}>Tổng tiền</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {preview.rows.slice(0, 100).map((row) => {
            const meta = ACTION_BADGE_MAP[row.action];
            return (
              <tr key={`${row.rowNumber}-${row.invoiceSeries}-${row.invoiceNumber}`} className={LEDGER_CLASS.row}>
                <td className={cn(td, 'whitespace-nowrap')}>
                  <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.label}</Tag>
                </td>
                <td className={cn(td, 'whitespace-nowrap font-mono font-semibold text-slate-900')}>
                  {row.invoiceSeries}-{row.invoiceNumber}
                </td>
                <td className={cn(td, 'whitespace-nowrap font-mono')}>
                  {row.invoiceDate ? row.invoiceDate.slice(0, 10) : '—'}
                </td>
                <td className={cn(td, 'max-w-xs')}>
                  <div className="truncate font-medium text-slate-800">{row.partnerName || row.message}</div>
                  <div className="font-mono text-xs text-slate-400">{row.partnerTaxCode}</div>
                </td>
                <td className={cn(td, num, 'font-semibold text-slate-900')}>{formatCurrency(row.totalAmount)}</td>
              </tr>
            );
          })}
        </tbody>
      </LedgerTable>
    </div>
  );
}
