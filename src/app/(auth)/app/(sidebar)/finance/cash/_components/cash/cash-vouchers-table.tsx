'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { DataTable, Tag, type Column, type RowSelection } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { VoucherRowActions, type VoucherRowHandlers } from '@/components/finance/voucher';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge, VOUCHER_STATUS_MAP } from '@/config/finance';
import { formatCurrency } from '@/utils/currency';
import type { VoucherSummary } from '@/types';

export interface CashVouchersTableProps extends VoucherRowHandlers {
  vouchers: VoucherSummary[];
  busyId: number | null;
  totalIn: number;
  totalOut: number;
  net: number;
  onOpenVoucherDetail: (voucherId: number) => void;
  selection?: RowSelection<VoucherSummary>;
}

const PRINT_LABEL = 'In 01-TT / 02-TT';

function StatusTag({ voucher }: { voucher: VoucherSummary }) {
  const meta = VOUCHER_STATUS_MAP[voucher.status];
  if (!meta) return null;
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

function VoucherTags({ voucher }: { voucher: VoucherSummary }) {
  const isReceipt = voucher.voucherType === 'cash_receipt';
  const tax = getTaxDeductibleBadge(voucher.isTaxDeductible);
  return (
    <>
      <Tag tone={isReceipt ? 'green' : 'red'}>{isReceipt ? 'Phiếu Thu' : 'Phiếu Chi'}</Tag>
      <Tag tone={voucher.hasValidInvoice ? 'blue' : 'slate'}>
        {voucher.hasValidInvoice ? 'Có HĐ' : 'Không HĐ'}
      </Tag>
      <Tag tone={FINANCE_BADGE_TONE_MAP[tax.variant]}>{tax.shortLabel || tax.label}</Tag>
    </>
  );
}

function VoucherNo({ voucher }: { voucher: VoucherSummary }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono font-bold text-slate-900">
      {voucher.voucherNo}
      {voucher.nonCashWarning && (
        <span role="img" aria-label="Chi tiền mặt đạt ngưỡng ≥ 5 triệu" title="Chi tiền mặt đạt ngưỡng ≥ 5 triệu">
          <AlertTriangle size={14} className="text-rose-500" />
        </span>
      )}
    </span>
  );
}

export function CashVouchersTable({
  vouchers,
  busyId,
  totalIn,
  totalOut,
  net,
  onOpenVoucherDetail,
  selection,
  ...handlers
}: CashVouchersTableProps) {
  const columns: Column<VoucherSummary>[] = [
    {
      key: 'voucher',
      header: 'Số CT / Ngày CT',
      colClassName: 'w-[14%]',
      render: (v) => (
        <div className="flex flex-col items-start gap-1">
          {/* Nút để mở chi tiết bằng bàn phím; click nổi lên dòng */}
          <button type="button" className="cursor-pointer">
            <VoucherNo voucher={v} />
          </button>
          <span className="whitespace-nowrap text-xs text-slate-500">{v.voucherDate}</span>
          <span className="xl:hidden">
            <StatusTag voucher={v} />
          </span>
        </div>
      ),
    },
    {
      key: 'content',
      header: 'Đối tượng / Diễn giải / Hóa đơn & Thuế (B4)',
      render: (v) => (
        <div className="flex flex-col gap-1">
          <span className="truncate font-semibold text-slate-800" title={v.description}>
            {v.description}
          </span>
          <span className="truncate text-xs text-slate-500">{v.partnerName || v.contactName || '---'}</span>
          <div className="flex flex-wrap gap-1">
            <VoucherTags voucher={v} />
          </div>
        </div>
      ),
    },
    {
      key: 'receipt',
      header: 'Thu (VNĐ)',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (v) => (
        <span className="font-semibold text-emerald-700">
          {v.voucherType === 'cash_receipt' ? formatCurrency(v.totalAmount) : '-'}
        </span>
      ),
    },
    {
      key: 'payment',
      header: 'Chi (VNĐ)',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (v) => (
        <span className="font-semibold text-rose-600">
          {v.voucherType !== 'cash_receipt' ? formatCurrency(v.totalAmount) : '-'}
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
      caption="Phiếu thu, phiếu chi tiền mặt. Bấm vào một dòng để xem chi tiết."
      rows={vouchers}
      rowKey={(v) => v.id}
      highlightId={(v) => v.id}
      selection={selection}
      columns={columns}
      tableClassName="min-w-[64rem] xl:min-w-[74rem]"
      onOpen={(v) => onOpenVoucherDetail(v.id)}
      card={(v) => {
        const isReceipt = v.voucherType === 'cash_receipt';
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2 text-sm">
              <VoucherNo voucher={v} />
              <StatusTag voucher={v} />
            </div>
            <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{v.description}</div>
            <div className="text-xs text-slate-500">{v.partnerName || v.contactName || '---'}</div>
            <div className="flex flex-wrap gap-1">
              <VoucherTags voucher={v} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
              <span className="text-xs text-slate-500">{v.voucherDate} • Quỹ TK 1111</span>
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
          content: (
            <div className="text-right">
              TỔNG CỘNG (không tính phiếu hủy) • Chênh lệch Thu - Chi: {formatCurrency(net)}
            </div>
          ),
          receipt: formatCurrency(totalIn),
          payment: formatCurrency(totalOut),
        },
        card: (
          <dl className="flex flex-col gap-1">
            <dt className="text-xs">TỔNG CỘNG (không tính phiếu hủy)</dt>
            <dd className="flex justify-between gap-2">
              <span>Thu</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalIn)}</span>
            </dd>
            <dd className="flex justify-between gap-2">
              <span>Chi</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalOut)}</span>
            </dd>
            <dd className="flex justify-between gap-2">
              <span>Chênh lệch Thu - Chi</span>
              <span className="font-mono tabular-nums">{formatCurrency(net)}</span>
            </dd>
          </dl>
        ),
      }}
    />
  );
}
