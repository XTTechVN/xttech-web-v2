'use client';

import React, { useMemo } from 'react';
import { CheckCircle2, Eye, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { Button, DataTable, IconAction, Tag, type Column, type RowSelection } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import {
  FINANCE_BADGE_TONE_MAP,
  getTaxDeductibleBadge,
  VOUCHER_STATUS_MAP,
  VOUCHER_TYPE_MAP,
} from '@/config/finance';
import type { VoucherSummary } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

interface JournalVouchersTableProps {
  vouchers: VoucherSummary[];
  busyId: number | null;
  onOpenVoucherDetail: (voucherId: number) => void;
  onPrint: (voucherId: number) => void;
  onPost: (voucherId: number) => void;
  onUnpost: (voucherId: number) => void;
  onDelete: (voucher: VoucherSummary) => void;
  selection?: RowSelection<VoucherSummary>;
}

function TypeTag({ voucher }: { voucher: VoucherSummary }) {
  const meta = VOUCHER_TYPE_MAP[voucher.voucherType];
  return (
    <Tag tone={FINANCE_BADGE_TONE_MAP[meta?.variant || 'default']}>
      {meta?.shortLabel || voucher.voucherType}
    </Tag>
  );
}

function StatusTag({ voucher }: { voucher: VoucherSummary }) {
  const meta = VOUCHER_STATUS_MAP[voucher.status];
  return (
    <Tag tone={FINANCE_BADGE_TONE_MAP[meta?.variant || 'default']}>
      {meta?.shortLabel || voucher.status}
    </Tag>
  );
}

function DeductibleTags({ voucher }: { voucher: VoucherSummary }) {
  const meta = getTaxDeductibleBadge(voucher.isTaxDeductible);
  return (
    <div className="flex flex-col items-start gap-0.5">
      <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>
      {!voucher.hasValidInvoice && <span className="text-[11px] text-slate-400">Không có HĐ GTGT</span>}
    </div>
  );
}

export function JournalVouchersTable({
  vouchers,
  busyId,
  onOpenVoucherDetail,
  onPrint,
  onPost,
  onUnpost,
  onDelete,
  selection,
}: JournalVouchersTableProps) {
  const totalAmount = useMemo(
    () => vouchers.reduce((sum, v) => sum + v.totalAmount, 0),
    [vouchers],
  );
  const totalLabel = `Tổng cộng (${vouchers.length} chứng từ)`;

  const actionsOf = (v: VoucherSummary) => {
    const busy = busyId === v.id;
    return [
      { show: true, label: 'Xem chi tiết', text: 'Chi tiết', Icon: Eye, disabled: false, className: undefined, run: () => onOpenVoucherDetail(v.id) },
      { show: true, label: 'In chứng từ', text: 'In', Icon: Printer, disabled: false, className: undefined, run: () => onPrint(v.id) },
      { show: v.status === 'draft' && Boolean(v._can?.post), label: 'Ghi sổ cái', text: 'Ghi sổ', Icon: CheckCircle2, disabled: busy, className: 'text-emerald-700', run: () => onPost(v.id) },
      { show: v.status === 'draft' && Boolean(v._can?.delete), label: 'Xóa chứng từ nháp', text: 'Xóa', Icon: Trash2, disabled: busy, className: 'text-rose-600', run: () => onDelete(v) },
      { show: v.status === 'posted' && Boolean(v._can?.unpost), label: 'Hủy ghi sổ', text: 'Hủy ghi sổ', Icon: RotateCcw, disabled: busy, className: 'text-amber-700', run: () => onUnpost(v.id) },
    ].filter((action) => action.show);
  };

  const voucherLink = (v: VoucherSummary) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenVoucherDetail(v.id);
      }}
      className="min-h-11 cursor-pointer whitespace-nowrap font-mono font-bold text-primary hover:underline lg:min-h-0"
    >
      {v.voucherNo}
    </button>
  );

  const columns: Column<VoucherSummary>[] = [
    {
      key: 'voucher',
      header: 'Số chứng từ',
      colClassName: 'w-[13%]',
      render: (v) => (
        <div className="flex flex-col items-start gap-1">
          {voucherLink(v)}
          <span className="flex flex-col items-start gap-1 xl:hidden">
            <span className="font-mono text-xs text-slate-500">{v.voucherDate.slice(0, 10)}</span>
            <TypeTag voucher={v} />
            <DeductibleTags voucher={v} />
          </span>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Ngày CT',
      wide: true,
      colClassName: 'w-[9%]',
      className: 'whitespace-nowrap px-2 font-mono',
      render: (v) => v.voucherDate.slice(0, 10),
    },
    { key: 'type', header: 'Loại CT', wide: true, colClassName: 'w-[8%]', className: 'px-2', render: (v) => <TypeTag voucher={v} /> },
    {
      key: 'description',
      header: 'Diễn giải & Công trình',
      className: 'px-2',
      render: (v) => (
        <div className="flex flex-col gap-0.5">
          <span className="line-clamp-2 font-medium text-slate-900">{v.description}</span>
          {v.projectName && (
            <span className="text-xs text-primary">
              CT: {v.projectCode ? `${v.projectCode} - ` : ''}
              {v.projectName}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'deductible',
      header: 'Tính hợp lệ thuế (B4)',
      wide: true,
      colClassName: 'w-[12%]',
      className: 'px-2',
      render: (v) => <DeductibleTags voucher={v} />,
    },
    {
      key: 'amount',
      header: 'Tổng tiền',
      colClassName: 'w-[13%]',
      className: MONEY_COL,
      render: (v) => <span className="font-bold text-slate-900">{formatCurrency(v.totalAmount)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      colClassName: 'w-[9%]',
      className: 'whitespace-nowrap px-2',
      render: (v) => <StatusTag voucher={v} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[12%]',
      className: 'px-2 text-right',
      render: (v) => (
        <div className="flex flex-wrap justify-end" onClick={(e) => e.stopPropagation()}>
          {actionsOf(v).map(({ label, Icon, disabled, className, run }) => (
            <IconAction
              key={label}
              label={label}
              disabled={disabled}
              className={cn('disabled:cursor-not-allowed disabled:opacity-40', className)}
              onClick={run}
            >
              <Icon size={16} />
            </IconAction>
          ))}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Chứng từ tổng hợp"
      rows={vouchers}
      rowKey={(v) => v.id}
      selection={selection}
      columns={columns}
      tableClassName="min-w-[60rem] xl:min-w-[76rem]"
      card={(v) => (
        <div className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            {voucherLink(v)}
            <span className="font-mono font-bold tabular-nums text-slate-900">{formatCurrency(v.totalAmount)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-slate-500">{v.voucherDate.slice(0, 10)}</span>
            <TypeTag voucher={v} />
            <StatusTag voucher={v} />
          </div>
          <span className="line-clamp-2 text-slate-700">{v.description}</span>
          {v.projectName && (
            <span className="text-xs text-primary">
              CT: {v.projectCode ? `${v.projectCode} - ` : ''}
              {v.projectName}
            </span>
          )}
          <DeductibleTags voucher={v} />
        </div>
      )}
      cardActions={(v) =>
        actionsOf(v).map(({ label, text, Icon, disabled, className, run }) => (
          <Button key={label} variant="outline" icon={<Icon size={16} />} disabled={disabled} className={className} onClick={run}>
            {text}
          </Button>
        ))
      }
      footer={{
        cells: { description: totalLabel, amount: formatCurrency(totalAmount) },
        card: (
          <div className="flex justify-between gap-2">
            <span>{totalLabel}</span>
            <span className="font-mono tabular-nums">{formatCurrency(totalAmount)}</span>
          </div>
        ),
      }}
    />
  );
}
