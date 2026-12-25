import React from 'react';
import type { SourceQueueItem } from '@/types';
import { formatCurrency } from '@/utils';

const money = (value: number | null) => (value === null ? '---' : formatCurrency(value));

/** Hợp đồng chưa thuế, số đã ghi và phần còn lại; kèm mọi cảnh báo của biên bản */
export function AcceptanceContractSummary({ item }: { item: SourceQueueItem }) {
  const remaining =
    item.contractAmountBeforeVat === null
      ? null
      : item.contractAmountBeforeVat - (item.existingRevenueAmount ?? 0);
  const rows = [
    { label: 'Hợp đồng chưa thuế', value: item.contractAmountBeforeVat },
    { label: 'Đã ghi doanh thu', value: item.existingRevenueAmount },
    { label: 'Đã ghi thuế', value: item.existingVatAmount },
    { label: 'Còn lại', value: remaining },
  ];
  const warnings = [
    ...(item.blockedCode ? [item.blockedMessage || item.blockedCode] : []),
    ...((item.existingRevenueAmount ?? 0) > 0
      ? ['Công trình này đã có doanh thu ghi trước. Kiểm tra để không ghi hai lần.']
      : []),
    ...item.warnings,
  ];

  return (
    <>
      <dl className="space-y-1 rounded-block border border-slate-200/80 bg-slate-50 p-3 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-2">
            <dt className="text-slate-500">{row.label}</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">{money(row.value)}</dd>
          </div>
        ))}
      </dl>
      {warnings.length > 0 && (
        <ul className="space-y-1 rounded-block border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
    </>
  );
}
