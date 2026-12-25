'use client';

import React, { useMemo } from 'react';
import { BookOpen, FileCheck } from 'lucide-react';
import { Button, DataTable, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import type { ArApAgingItem } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import { AGING_BUCKETS } from './debts.constants';

interface PartnerAgingTableProps {
  kind: 'receivable' | 'payable';
  items: ArApAgingItem[];
  onSelectPartner: (partner: ArApAgingItem) => void;
  /** Trả `undefined` thì dòng đó không có nút biên bản đối chiếu */
  getConfirmAction?: (partner: ArApAgingItem) => (() => void) | undefined;
}

const sumBy = (items: ArApAgingItem[], pick: (item: ArApAgingItem) => number) =>
  items.reduce((sum, item) => sum + pick(item), 0);

const partnerSub = (item: ArApAgingItem) =>
  `${item.partnerCode ? `${item.partnerCode} • ` : ''}${item.partnerPhone || 'Chưa có SĐT'}`;

export function PartnerAgingTable({
  kind,
  items,
  onSelectPartner,
  getConfirmAction,
}: PartnerAgingTableProps) {
  const buckets = AGING_BUCKETS[kind];
  const amounts = useMemo(
    () => [
      { key: 'totalDebit' as const, header: 'Tổng Nợ', tone: '' },
      { key: 'totalCredit' as const, header: 'Tổng Có', tone: '' },
      { key: 'netBalance' as const, header: 'Số dư hiện tại', tone: 'font-bold text-primary' },
      ...buckets,
    ],
    [buckets],
  );
  const totals = useMemo(
    () => amounts.map((col) => ({ ...col, total: sumBy(items, (item) => item[col.key]) })),
    [amounts, items],
  );
  const totalLabel = `Tổng cộng (${items.length})`;

  const actionsOf = (item: ArApAgingItem) => {
    const onConfirm = getConfirmAction?.(item);
    return (
      <>
        <Button variant="ghost" icon={<BookOpen size={16} />} onClick={() => onSelectPartner(item)}>
          Chi tiết
        </Button>
        {onConfirm && (
          <Button variant="ghost" icon={<FileCheck size={16} />} onClick={onConfirm}>
            Biên bản đối chiếu
          </Button>
        )}
      </>
    );
  };

  const columns: Column<ArApAgingItem>[] = [
    {
      key: 'partner',
      header: 'Đối tượng',
      render: (item) => (
        <>
          <div className="font-semibold text-slate-900">{item.partnerName}</div>
          <div className="text-xs text-slate-500">{partnerSub(item)}</div>
        </>
      ),
    },
    ...amounts.map(
      (col): Column<ArApAgingItem> => ({
        key: col.key,
        header: col.header,
        colClassName: 'w-[9%]',
        className: MONEY_COL,
        render: (item) => <span className={col.tone}>{formatCurrency(item[col.key])}</span>,
      }),
    ),
    {
      key: 'actions',
      header: 'Sổ CT',
      colClassName: 'w-[9%]',
      className: 'px-2 text-right',
      render: (item) => <div className="flex flex-col items-end">{actionsOf(item)}</div>,
    },
  ];

  return (
    <DataTable
      caption="Báo cáo tuổi nợ theo đối tượng"
      rows={items}
      rowKey={(item) => `${item.partnerType}-${item.partnerId}`}
      columns={columns}
      tableClassName="min-w-[96rem]"
      card={(item) => (
        <div className="flex flex-col gap-1.5 text-sm">
          <div>
            <div className="font-semibold text-slate-900">{item.partnerName}</div>
            <div className="text-xs text-slate-500">{partnerSub(item)}</div>
          </div>
          <dl className="flex flex-col gap-0.5">
            {amounts.map((col) => (
              <div key={col.key} className="flex justify-between gap-2">
                <dt className="text-xs text-slate-500">{col.header}</dt>
                <dd className={cn('font-mono tabular-nums', col.tone)}>{formatCurrency(item[col.key])}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      cardActions={actionsOf}
      footer={{
        cells: {
          partner: totalLabel,
          ...Object.fromEntries(totals.map((col) => [col.key, formatCurrency(col.total)])),
        },
        card: (
          <dl className="flex flex-col gap-0.5">
            <dt>{totalLabel}</dt>
            {totals.map((col) => (
              <dd key={col.key} className="flex justify-between gap-2">
                <span className="text-xs">{col.header}</span>
                <span className="font-mono tabular-nums">{formatCurrency(col.total)}</span>
              </dd>
            ))}
          </dl>
        ),
      }}
    />
  );
}
