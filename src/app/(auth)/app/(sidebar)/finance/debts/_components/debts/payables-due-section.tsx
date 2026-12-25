'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Alert } from '@/components';
import { Select, TabState, Tag } from '@/components-remake';
import { getPayablesDueReport } from '@/actions';
import type { PayablesDueItem } from '@/types';
import { formatCurrency, getErrorMessage } from '@/utils';
import { cn } from '@/utils/cn';
import { PAYABLE_WEEK_OPTIONS } from './debts.constants';
import { groupPayablesDue } from './payables-due-groups';

interface PayablesDueSectionProps {
  asOfDate: string;
  refreshSignal: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

function DueRow({
  item,
  onOpenVoucherDetail,
}: {
  item: PayablesDueItem;
  onOpenVoucherDetail: (voucherId: number) => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
      <div className="min-w-0 flex-1 basis-48">
        <div className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.supplierName}</div>
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          {item.invoiceNumber && <span>{`Hóa đơn ${item.invoiceNumber}`}</span>}
          {item.voucherId !== null && (
            <button
              type="button"
              onClick={() => onOpenVoucherDetail(item.voucherId as number)}
              className="inline-flex min-h-11 cursor-pointer items-center font-mono text-primary underline md:min-h-0"
            >
              {item.voucherNo || `CT #${item.voucherId}`}
            </button>
          )}
          <span>{`Hạn ${dayjs(item.dueDate).format('DD/MM/YYYY')}`}</span>
          {item.daysOverdue > 0 && <Tag tone="red">{`Trễ ${item.daysOverdue} ngày`}</Tag>}
        </div>
      </div>
      <span className="font-mono font-bold tabular-nums text-slate-900">{formatCurrency(item.amount)}</span>
    </li>
  );
}

export function PayablesDueSection({ asOfDate, refreshSignal, onOpenVoucherDetail }: PayablesDueSectionProps) {
  const [weeks, setWeeks] = useState('4');
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'payables-due', asOfDate, weeks, refreshSignal],
    queryFn: () => getPayablesDueReport({ asOfDate, weeks: Number(weeks) }),
  });
  const groups = useMemo(
    () => (data ? groupPayablesDue(data.items, data.asOfDate) : []),
    [data],
  );

  return (
    <section aria-label="Sắp đến hạn trả" className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold text-slate-800">Sắp đến hạn trả</h3>
        <Select
          label="Khoảng thời gian"
          labelClassName="sr-only"
          value={weeks}
          options={PAYABLE_WEEK_OPTIONS}
          onChange={setWeeks}
        />
      </div>

      {data && (
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="red">{`Quá hạn: ${formatCurrency(data.overdueAmount)}`}</Tag>
          <Tag>{`Chưa có hạn: ${formatCurrency(data.noDueAmount)}`}</Tag>
        </div>
      )}

      {isError && (
        <Alert variant="danger" title="Không thể tải danh sách sắp đến hạn">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !data}
        onRetry={() => refetch()}
        empty={groups.length === 0}
        emptyText="Không có khoản quá hạn hoặc đến hạn trong khoảng thời gian đã chọn."
      >
        <div className="space-y-2">
          {groups.map((group) => (
            <div key={group.key} className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
              <div
                className={cn(
                  'flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700',
                  group.overdue && 'bg-rose-50 text-rose-800',
                )}
              >
                <span>{group.label}</span>
                <span className="font-mono tabular-nums">{formatCurrency(group.total)}</span>
              </div>
              <ul className="divide-y divide-slate-100 text-sm">
                {group.items.map((item, index) => (
                  <DueRow
                    key={`${item.invoiceId}-${item.voucherId}-${item.dueDate}-${index}`}
                    item={item}
                    onOpenVoucherDetail={onOpenVoucherDetail}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </TabState>
    </section>
  );
}
