'use client';

import React, { useMemo } from 'react';
import { CalendarClock, Edit3, GitCompareArrows, ListChecks, Trash2 } from 'lucide-react';
import { Button, DataTable, IconAction, type Column, type RowSelection } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { usePageTransition } from '@/contexts';
import { useCan } from '@/hooks';
import type { TaxInvoice } from '@/types';
import { formatCurrency } from '@/utils';
import { DueDateText } from './tax-invoice-due';
import { DeductibleTag, DirectionTag, SettlementTag, StatusTag, VatRateTag, VoucherLink } from './tax-invoice-tags';

interface TaxInvoicesTableProps {
  invoices: TaxInvoice[];
  onEdit: (invoice: TaxInvoice) => void;
  onDelete: (invoice: TaxInvoice) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onOpenLines: (invoice: TaxInvoice) => void;
  onChangeDueDate: (invoice: TaxInvoice) => void;
  selection?: RowSelection<TaxInvoice>;
}

export function TaxInvoicesTable({
  invoices,
  onEdit,
  onDelete,
  onOpenVoucherDetail,
  onOpenLines,
  onChangeDueDate,
  selection,
}: TaxInvoicesTableProps) {
  const { can } = useCan();
  const { navigateTo } = usePageTransition();
  // Chỉ hóa đơn đầu vào có trạng thái đối chiếu mới đối chiếu được
  const canSettle = (inv: TaxInvoice) => inv.direction === 'input' && inv.settlementStatus !== null;
  const settle = (inv: TaxInvoice) => navigateTo(`/app/finance/debts/settlements/${inv.id}`);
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
      key: 'due',
      header: 'Hạn thanh toán',
      colClassName: 'w-[9%]',
      className: 'px-2',
      render: (inv) => (
        <div className="flex flex-col items-start" onClick={(e) => e.stopPropagation()}>
          <DueDateText invoice={inv} />
          {canUpdate && inv.direction === 'input' && (
            <button
              type="button"
              onClick={() => onChangeDueDate(inv)}
              className="cursor-pointer text-xs font-medium text-primary underline"
            >
              Đổi hạn
            </button>
          )}
        </div>
      ),
    },
    {
      key: 'voucher',
      header: 'Chứng từ',
      colClassName: 'w-[9%]',
      className: 'whitespace-nowrap px-2',
      render: (inv) => <VoucherLink invoice={inv} emptyText="Chưa gắn" onOpen={onOpenVoucherDetail} />,
    },
    {
      key: 'settlement',
      header: 'Đối chiếu',
      colClassName: 'w-[9%]',
      className: 'px-2',
      render: (inv) => <SettlementTag invoice={inv} />,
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
      colClassName: 'w-[11%]',
      className: 'px-2 text-right',
      render: (inv) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canSettle(inv) && (
            <IconAction label="Đối chiếu" onClick={() => settle(inv)}>
              <GitCompareArrows size={16} />
            </IconAction>
          )}
          {inv.direction === 'input' && (
            <IconAction label="Dòng hàng & ghép mã" onClick={() => onOpenLines(inv)}>
              <ListChecks size={16} />
            </IconAction>
          )}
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
      tableClassName="min-w-[102rem]"
      card={(inv) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <DirectionTag invoice={inv} />
              <DeductibleTag invoice={inv} />
              <StatusTag invoice={inv} />
              {inv.settlementStatus && <SettlementTag invoice={inv} />}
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
          {inv.direction === 'input' && (
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="text-slate-500">Hạn thanh toán</span>
              <span className="text-right">
                <DueDateText invoice={inv} />
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <VatRateTag invoice={inv} />
              <span className="font-mono tabular-nums">{formatCurrency(inv.vatAmount)}</span>
            </span>
            <VoucherLink invoice={inv} emptyText="Chưa gắn CT" onOpen={onOpenVoucherDetail} />
          </div>
        </div>
      )}
      cardActions={(inv) => (
        <>
          {canSettle(inv) && (
            <Button variant="outline" icon={<GitCompareArrows size={16} />} onClick={() => settle(inv)}>
              Đối chiếu
            </Button>
          )}
          {inv.direction === 'input' && (
            <Button variant="outline" icon={<ListChecks size={16} />} onClick={() => onOpenLines(inv)}>
              Dòng hàng
            </Button>
          )}
          {canUpdate && inv.direction === 'input' && (
            <Button variant="outline" icon={<CalendarClock size={16} />} onClick={() => onChangeDueDate(inv)}>
              Đổi hạn
            </Button>
          )}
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
      )}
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
