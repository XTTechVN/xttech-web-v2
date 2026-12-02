'use client';

import React from 'react';
import { CheckCircle2, FilePlus2, Loader2, XCircle } from 'lucide-react';
import { Button, DataTable, IconAction, Tag, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { CASH_COUNT_STATUS_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { CashCountMinute } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

export interface CashCountTableProps {
  rows: CashCountMinute[];
  busyId: number | null;
  canCashierConfirm: boolean;
  canCreate: boolean;
  onConfirm: (minute: CashCountMinute) => void;
  onCreateAdjustment: (minute: CashCountMinute) => void;
  onVoid: (minute: CashCountMinute) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const differenceTone = (amount: number) =>
  amount > 0 ? 'text-emerald-700' : amount < 0 ? 'text-rose-700' : 'text-slate-500';

const differenceText = (amount: number) => `${amount > 0 ? '+' : ''}${formatCurrency(amount)}`;

function StatusTag({ minute }: { minute: CashCountMinute }) {
  const meta = CASH_COUNT_STATUS_MAP[minute.status];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

export function CashCountTable({
  rows,
  busyId,
  canCashierConfirm,
  canCreate,
  onConfirm,
  onCreateAdjustment,
  onVoid,
  onOpenVoucherDetail,
}: CashCountTableProps) {
  const actionsOf = (m: CashCountMinute) => {
    const busy = busyId === m.id;
    return [
      {
        show: m.status === 'draft' && canCashierConfirm,
        label: 'Xác nhận',
        Icon: CheckCircle2,
        variant: 'primary' as const,
        loading: busy,
        run: onConfirm,
      },
      {
        show:
          canCreate && m.status === 'confirmed' && m.differenceAmount !== 0 && !m.adjustmentVoucherId,
        label: 'Tạo phiếu điều chỉnh',
        Icon: FilePlus2,
        variant: 'outline' as const,
        loading: busy,
        run: onCreateAdjustment,
      },
      {
        show: canCreate && m.status === 'draft',
        label: 'Hủy',
        Icon: XCircle,
        variant: 'ghost' as const,
        loading: false,
        run: onVoid,
      },
    ].filter((action) => action.show);
  };

  const voucherLink = (m: CashCountMinute) =>
    m.adjustmentVoucherId ? (
      <button
        type="button"
        onClick={() => onOpenVoucherDetail(m.adjustmentVoucherId!)}
        className="min-h-11 cursor-pointer whitespace-nowrap font-mono text-sm font-bold text-primary underline lg:min-h-0"
      >
        {m.adjustmentVoucherNo || `#${m.adjustmentVoucherId}`}
      </button>
    ) : (
      <span className="text-slate-400">---</span>
    );

  const columns: Column<CashCountMinute>[] = [
    {
      key: 'minute',
      header: 'Số BB / Ngày kiểm',
      render: (m) => (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-nowrap font-mono font-bold text-slate-900">{m.minuteNo}</span>
          <span className="font-mono text-xs text-slate-500">{m.countDate}</span>
          <span className="flex flex-col items-start gap-1 xl:hidden">
            <StatusTag minute={m} />
            {m.adjustmentVoucherId && voucherLink(m)}
          </span>
        </div>
      ),
    },
    {
      key: 'book',
      header: 'Số dư sổ quỹ',
      colClassName: 'w-[15%]',
      className: MONEY_COL,
      render: (m) => formatCurrency(m.bookBalance),
    },
    {
      key: 'actual',
      header: 'Thực kiểm',
      colClassName: 'w-[15%]',
      className: MONEY_COL,
      render: (m) => <span className="font-semibold text-slate-900">{formatCurrency(m.actualBalance)}</span>,
    },
    {
      key: 'difference',
      header: 'Chênh lệch',
      colClassName: 'w-[15%]',
      className: MONEY_COL,
      render: (m) => (
        <span className={cn('font-bold', differenceTone(m.differenceAmount))}>
          {differenceText(m.differenceAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      wide: true,
      colClassName: 'w-[9%]',
      className: 'whitespace-nowrap px-2',
      render: (m) => <StatusTag minute={m} />,
    },
    {
      key: 'voucher',
      header: 'Phiếu xử lý',
      wide: true,
      colClassName: 'w-[12%]',
      className: 'px-2',
      render: voucherLink,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[11%]',
      className: 'px-2 text-right',
      render: (m) => (
        <div className="flex justify-end">
          {actionsOf(m).map(({ label, Icon, loading, run }) => (
            <IconAction
              key={label}
              label={label}
              disabled={busyId === m.id}
              className="disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => run(m)}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Icon size={16} />}
            </IconAction>
          ))}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Biên bản kiểm kê quỹ tiền mặt"
      rows={rows}
      rowKey={(m) => m.id}
      columns={columns}
      tableClassName="min-w-[64rem] xl:min-w-[76rem]"
      card={(m) => (
        <div className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono font-bold text-slate-900">{m.minuteNo}</span>
            <StatusTag minute={m} />
          </div>
          <span className="font-mono text-xs text-slate-500">{m.countDate}</span>
          <dl className="flex flex-col gap-1 border-t border-slate-100 pt-1.5">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Số dư sổ quỹ</dt>
              <dd className="font-mono tabular-nums">{formatCurrency(m.bookBalance)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Thực kiểm</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900">
                {formatCurrency(m.actualBalance)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Chênh lệch</dt>
              <dd className={cn('font-mono font-bold tabular-nums', differenceTone(m.differenceAmount))}>
                {differenceText(m.differenceAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">Phiếu xử lý</dt>
              <dd>{voucherLink(m)}</dd>
            </div>
          </dl>
        </div>
      )}
      cardActions={(m) => {
        const actions = actionsOf(m);
        if (actions.length === 0) return null;
        return actions.map(({ label, Icon, variant, loading, run }) => (
          <Button
            key={label}
            variant={variant}
            loading={loading}
            disabled={busyId === m.id}
            icon={<Icon size={16} />}
            onClick={() => run(m)}
          >
            {label}
          </Button>
        ));
      }}
    />
  );
}
