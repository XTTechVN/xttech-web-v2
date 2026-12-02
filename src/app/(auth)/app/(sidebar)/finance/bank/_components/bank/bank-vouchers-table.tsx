'use client';

import React from 'react';
import { DataTable, Tag, type Column, type RowSelection } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { VoucherRowActions, type VoucherRowHandlers } from '@/components/finance/voucher';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge, VOUCHER_STATUS_MAP } from '@/config/finance';
import { formatCurrency } from '@/utils/currency';
import type { VoucherSummary } from '@/types';

export interface BankVouchersTableProps extends VoucherRowHandlers {
  vouchers: VoucherSummary[];
  busyId: number | null;
  totalIn: number;
  totalOut: number;
  onOpenVoucherDetail: (voucherId: number) => void;
  selection?: RowSelection<VoucherSummary>;
}

const PRINT_LABEL = 'In UNC / Báo Có';

function StatusTag({ voucher }: { voucher: VoucherSummary }) {
  const meta = VOUCHER_STATUS_MAP[voucher.status];
  if (!meta) return null;
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

function TypeTag({ voucher }: { voucher: VoucherSummary }) {
  const isReceipt = voucher.voucherType === 'bank_receipt';
  return <Tag tone={isReceipt ? 'green' : 'amber'}>{isReceipt ? 'Báo Có' : 'UNC'}</Tag>;
}

function InvoiceTaxTags({ voucher }: { voucher: VoucherSummary }) {
  const tax = getTaxDeductibleBadge(voucher.isTaxDeductible);
  return (
    <>
      <Tag tone={voucher.hasValidInvoice ? 'blue' : 'slate'}>
        {voucher.hasValidInvoice ? 'Có HĐ' : 'Không HĐ'}
      </Tag>
      <Tag tone={FINANCE_BADGE_TONE_MAP[tax.variant]}>{tax.shortLabel || tax.label}</Tag>
    </>
  );
}

const bankText = (voucher: VoucherSummary) =>
  voucher.bankAccountNumber ? `${voucher.bankName} - ${voucher.bankAccountNumber}` : null;

export function BankVouchersTable({
  vouchers,
  busyId,
  totalIn,
  totalOut,
  onOpenVoucherDetail,
  selection,
  ...handlers
}: BankVouchersTableProps) {
  const columns: Column<VoucherSummary>[] = [
    {
      key: 'voucher',
      header: 'Số CT / Ngày CT',
      colClassName: 'w-[14%]',
      render: (v) => (
        <div className="flex flex-col items-start gap-1">
          {/* Nút để mở chi tiết bằng bàn phím; click nổi lên dòng */}
          <button
            type="button"
            className="cursor-pointer whitespace-nowrap font-mono font-bold text-slate-900"
          >
            {v.voucherNo}
          </button>
          <span className="whitespace-nowrap text-xs text-slate-500">{v.voucherDate}</span>
          <span className="xl:hidden">
            <StatusTag voucher={v} />
          </span>
        </div>
      ),
    },
    {
      key: 'bank',
      header: 'TK Ngân hàng',
      wide: true,
      colClassName: 'w-[16%]',
      className: 'px-2',
      render: (v) => (
        <div className="flex flex-col items-start gap-1">
          <TypeTag voucher={v} />
          {bankText(v) && <span className="font-mono text-xs text-slate-500">{bankText(v)}</span>}
        </div>
      ),
    },
    {
      key: 'content',
      header: 'Đối tượng / Nội dung / Hóa đơn & Thuế (B4)',
      render: (v) => (
        <div className="flex flex-col gap-1">
          <span className="truncate font-semibold text-slate-800" title={v.description}>
            {v.description}
          </span>
          <span className="truncate text-xs text-slate-500">{v.partnerName || v.contactName || '---'}</span>
          {bankText(v) && (
            <span className="truncate font-mono text-xs text-slate-500 xl:hidden">{bankText(v)}</span>
          )}
          <div className="flex flex-wrap gap-1">
            <span className="xl:hidden">
              <TypeTag voucher={v} />
            </span>
            <InvoiceTaxTags voucher={v} />
          </div>
        </div>
      ),
    },
    {
      key: 'receipt',
      header: 'Báo Có (+ Thu)',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (v) => (
        <span className="font-semibold text-emerald-700">
          {v.voucherType === 'bank_receipt' ? formatCurrency(v.totalAmount) : '-'}
        </span>
      ),
    },
    {
      key: 'payment',
      header: 'UNC (- Chi)',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (v) => (
        <span className="font-semibold text-rose-600">
          {v.voucherType !== 'bank_receipt' ? formatCurrency(v.totalAmount) : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      wide: true,
      colClassName: 'w-[8%]',
      className: 'whitespace-nowrap px-2',
      render: (v) => <StatusTag voucher={v} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[10%]',
      className: 'px-2 text-right',
      render: (v) => (
        <div
          className="ml-auto flex w-18 flex-wrap justify-end xl:w-max xl:flex-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          <VoucherRowActions
            voucher={v}
            busy={busyId === v.id}
            printLabel={PRINT_LABEL}
            display="icon"
            {...handlers}
          />
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Báo Có và Ủy nhiệm chi ngân hàng. Bấm vào một dòng để xem chi tiết."
      rows={vouchers}
      rowKey={(v) => v.id}
      selection={selection}
      columns={columns}
      tableClassName="min-w-[64rem] xl:min-w-[76rem]"
      onOpen={(v) => onOpenVoucherDetail(v.id)}
      card={(v) => {
        const isReceipt = v.voucherType === 'bank_receipt';
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2 text-sm">
              <span className="font-mono font-bold text-slate-900">{v.voucherNo}</span>
              <StatusTag voucher={v} />
            </div>
            <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{v.description}</div>
            <div className="text-xs text-slate-500">{v.partnerName || v.contactName || '---'}</div>
            <div className="flex flex-wrap gap-1">
              <TypeTag voucher={v} />
              <InvoiceTaxTags voucher={v} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
              <span className="text-xs text-slate-500">
                {v.voucherDate} • {bankText(v) || 'NH'}
              </span>
              <span
                className={`font-mono text-sm font-bold tabular-nums ${isReceipt ? 'text-emerald-700' : 'text-rose-600'}`}
              >
                {isReceipt ? '+' : '-'}
                {formatCurrency(v.totalAmount)}
              </span>
            </div>
          </div>
        );
      }}
      cardActions={(v) => (
        <VoucherRowActions
          voucher={v}
          busy={busyId === v.id}
          printLabel={PRINT_LABEL}
          display="button"
          {...handlers}
        />
      )}
      footer={{
        cells: {
          content: <div className="text-right">TỔNG PHÁT SINH NGÂN HÀNG:</div>,
          receipt: formatCurrency(totalIn),
          payment: formatCurrency(totalOut),
        },
        card: (
          <dl className="flex flex-col gap-1">
            <dt className="text-xs">TỔNG PHÁT SINH NGÂN HÀNG</dt>
            <dd className="flex justify-between gap-2">
              <span>Báo Có (+ Thu)</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalIn)}</span>
            </dd>
            <dd className="flex justify-between gap-2">
              <span>UNC (- Chi)</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalOut)}</span>
            </dd>
          </dl>
        ),
      }}
    />
  );
}
