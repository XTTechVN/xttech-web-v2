'use client';

import React, { useMemo } from 'react';
import { Edit3, Eye, Trash2 } from 'lucide-react';
import { Button, DataTable, IconAction, Tag, type Column, type RowSelection } from '@/components-remake';
import {
  FINANCE_BADGE_TONE_MAP,
  TAX_INVOICE_DIRECTION_MAP,
  VAT_RATE_MAP,
} from '@/config/finance';
import { MONEY_COL } from '@/components/finance/shared';
import { useCan } from '@/hooks';
import type { TaxInvoice, TaxInvoiceStatus } from '@/types';
import { formatCurrency } from '@/utils';
import { INVOICE_DEDUCTIBLE_BADGE_MAP, INVOICE_STATUS_MAP } from './tax.constants';

interface TaxInvoicesTableProps {
  invoices: TaxInvoice[];
  onEdit: (invoice: TaxInvoice) => void;
  onDelete: (invoice: TaxInvoice) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  selection?: RowSelection<TaxInvoice>;
}

function DirectionTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = TAX_INVOICE_DIRECTION_MAP[invoice.direction];
  return (
    <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>
      {meta?.shortLabel || invoice.direction}
    </Tag>
  );
}

function DeductibleTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = INVOICE_DEDUCTIBLE_BADGE_MAP[invoice.isTaxDeductible ? 'true' : 'false'];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel}</Tag>;
}

function StatusTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = INVOICE_STATUS_MAP[invoice.status as TaxInvoiceStatus];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.label || invoice.status}</Tag>;
}

function VatRateTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = VAT_RATE_MAP[invoice.vatRate];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel || invoice.vatRate}</Tag>;
}

function VoucherLink({
  invoice,
  emptyText,
  onOpen,
}: {
  invoice: TaxInvoice;
  emptyText: string;
  onOpen: (voucherId: number) => void;
}) {
  const voucherId = invoice.voucherId;
  if (!voucherId) return <span className="text-xs text-slate-400">{emptyText}</span>;
  return (
    <button
      type="button"
      onClick={() => onOpen(voucherId)}
      className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-primary hover:underline"
    >
      <Eye size={12} />
      {invoice.voucherNo || `#${voucherId}`}
    </button>
  );
}

export function TaxInvoicesTable({
  invoices,
  onEdit,
  onDelete,
  onOpenVoucherDetail,
  selection,
}: TaxInvoicesTableProps) {
  const { can } = useCan();
  const canUpdate = can('finance_voucher:update');
  const canDelete = can('finance_voucher:delete');
  const totals = useMemo(
    () =>
      invoices.reduce(
        (acc, inv) => ({
          taxable: acc.taxable + inv.taxableAmount,
          vat: acc.vat + inv.vatAmount,
          total: acc.total + inv.totalAmount,
        }),
        { taxable: 0, vat: 0, total: 0 },
      ),
    [invoices],
  );

  const columns: Column<TaxInvoice>[] = [
    {
      key: 'invoice',
      header: 'Loại / Ký hiệu - Số HĐ / Ngày HĐ',
      colClassName: 'w-[14%]',
      render: (inv) => (
        <div className="flex flex-col items-start gap-1">
          <DirectionTag invoice={inv} />
          <span className="whitespace-nowrap font-mono font-bold text-slate-900">
            {inv.invoiceSeries}-{inv.invoiceNumber}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {inv.invoiceDate.slice(0, 10)} • Kỳ T{inv.taxPeriodMonth}/{inv.taxPeriodYear}
          </span>
        </div>
      ),
    },
    {
      key: 'partner',
      header: 'MST & Đối tác',
      render: (inv) => (
        <div className="flex flex-col">
          <span className="truncate font-semibold text-slate-900" title={inv.partnerName}>
            {inv.partnerName}
          </span>
          <span className="truncate font-mono text-xs text-slate-500">MST: {inv.partnerTaxCode}</span>
        </div>
      ),
    },
    {
      key: 'taxable',
      header: 'Chưa thuế',
      colClassName: 'w-[12%]',
      className: MONEY_COL,
      render: (inv) => formatCurrency(inv.taxableAmount),
    },
    {
      key: 'vat',
      header: 'Thuế suất / Tiền thuế',
      colClassName: 'w-[12%]',
      className: MONEY_COL,
      render: (inv) => (
        <div className="flex flex-col items-end gap-1">
          <VatRateTag invoice={inv} />
          <span>{formatCurrency(inv.vatAmount)}</span>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Tổng tiền',
      colClassName: 'w-[12%]',
      className: MONEY_COL,
      render: (inv) => <span className="font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</span>,
    },
    {
      key: 'voucher',
      header: 'Chứng từ',
      colClassName: 'w-[9%]',
      className: 'whitespace-nowrap px-2',
      render: (inv) => <VoucherLink invoice={inv} emptyText="Chưa gắn" onOpen={onOpenVoucherDetail} />,
    },
    {
      key: 'status',
      header: 'Khấu trừ / B4 / Trạng thái',
      colClassName: 'w-[11%]',
      className: 'px-2',
      render: (inv) => (
        <div className="flex flex-col items-start gap-1">
          <DeductibleTag invoice={inv} />
          <StatusTag invoice={inv} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[8%]',
      className: 'px-2 text-right',
      render: (inv) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canUpdate && (
            <IconAction label="Sửa" onClick={() => onEdit(inv)}>
              <Edit3 size={16} />
            </IconAction>
          )}
          {canDelete && (
            <IconAction label="Xóa" danger onClick={() => onDelete(inv)}>
              <Trash2 size={16} />
            </IconAction>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Danh sách hóa đơn thuế GTGT đầu vào và đầu ra"
      rows={invoices}
      rowKey={(inv) => inv.id}
      selection={selection}
      columns={columns}
      tableClassName="min-w-[84rem]"
      card={(inv) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <DirectionTag invoice={inv} />
              <DeductibleTag invoice={inv} />
              <StatusTag invoice={inv} />
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-primary">
              {formatCurrency(inv.totalAmount)}
            </span>
          </div>
          <div className="font-mono text-sm font-bold text-slate-900">
            {inv.invoiceSeries}-{inv.invoiceNumber}
          </div>
          <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{inv.partnerName}</div>
          <div className="text-xs text-slate-500">
            MST: {inv.partnerTaxCode} • {inv.invoiceDate.slice(0, 10)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <VatRateTag invoice={inv} />
              <span className="font-mono tabular-nums">{formatCurrency(inv.vatAmount)}</span>
            </span>
            <VoucherLink invoice={inv} emptyText="Chưa gắn CT" onOpen={onOpenVoucherDetail} />
          </div>
        </div>
      )}
      cardActions={
        canUpdate || canDelete
          ? (inv) => (
              <>
                {canUpdate && (
                  <Button variant="outline" icon={<Edit3 size={16} />} onClick={() => onEdit(inv)}>
                    Sửa
                  </Button>
                )}
                {canDelete && (
                  <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => onDelete(inv)}>
                    Xóa
                  </Button>
                )}
              </>
            )
          : undefined
      }
      footer={{
        cells: {
          partner: <div className="text-right">TỔNG CỘNG ({invoices.length} hóa đơn)</div>,
          taxable: formatCurrency(totals.taxable),
          vat: formatCurrency(totals.vat),
          total: formatCurrency(totals.total),
        },
        card: (
          <dl className="flex flex-col gap-1">
            <dt className="text-xs">TỔNG CỘNG ({invoices.length} hóa đơn)</dt>
            <dd className="flex justify-between gap-2">
              <span>Chưa thuế</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.taxable)}</span>
            </dd>
            <dd className="flex justify-between gap-2">
              <span>Tiền thuế</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.vat)}</span>
            </dd>
            <dd className="flex justify-between gap-2">
              <span>Tổng tiền</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.total)}</span>
            </dd>
          </dl>
        ),
      }}
    />
  );
}
