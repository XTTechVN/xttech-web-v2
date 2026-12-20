'use client';

import React from 'react';
import { DataTable, Tag, type Column } from '@/components-remake';
import { COST_ACCRUAL_STATUS_MAP, COST_RECONCILIATION_SOURCE_MAP, RECEIPT_REASON_MAP } from '@/config';
import type { CostAccrualItem } from '@/types';
import { cn, formatCurrency } from '@/utils';

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString('vi-VN') : '—');

const sourceLabel = (item: CostAccrualItem) =>
  item.receiptReason
    ? RECEIPT_REASON_MAP[item.receiptReason] || item.receiptReason
    : COST_RECONCILIATION_SOURCE_MAP[item.sourceType];

const amountClass = (amount: number) => cn('tabular-nums font-semibold', amount < 0 ? 'text-green-700' : 'text-slate-900');

const draftTag = (item: CostAccrualItem) =>
  item.hasDraftVoucher ? <Tag tone="amber">Có chứng từ nháp</Tag> : null;

const COLUMNS: Column<CostAccrualItem>[] = [
  {
    key: 'code',
    header: 'Chứng từ',
    render: (item) => (
      <div>
        <div className="font-semibold tabular-nums text-slate-900">{item.code}</div>
        <div className="text-xs text-slate-500">{sourceLabel(item)}</div>
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    render: (item) => (
      <div className="flex flex-wrap items-center gap-1">
        <Tag>{COST_ACCRUAL_STATUS_MAP[item.status] || item.status}</Tag>
        {draftTag(item)}
      </div>
    ),
  },
  { key: 'occurredAt', header: 'Ngày', render: (item) => formatDate(item.occurredAt) },
  {
    key: 'amount',
    header: 'Số tiền',
    className: 'text-right',
    render: (item) => <span className={amountClass(item.amount)}>{formatCurrency(item.amount)}</span>,
  },
];

export function ProjectCostAccrualTable({ items }: { items: CostAccrualItem[] }) {
  return (
    <DataTable
      caption="Chi phí đã duyệt nhưng chưa hạch toán"
      rows={items}
      rowKey={(item) => `${item.sourceType}-${item.sourceId}`}
      columns={COLUMNS}
      card={(item) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold tabular-nums text-slate-900">{item.code}</span>
            <span className={amountClass(item.amount)}>{formatCurrency(item.amount)}</span>
          </div>
          <div className="text-slate-500">
            {sourceLabel(item)} · {COST_ACCRUAL_STATUS_MAP[item.status] || item.status} · {formatDate(item.occurredAt)}
          </div>
          {draftTag(item)}
        </div>
      )}
    />
  );
}
