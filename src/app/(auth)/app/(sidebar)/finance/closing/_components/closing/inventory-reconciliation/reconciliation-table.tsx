'use client';

import { DataTable, Tag, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { RECONCILIATION_CAUSE_MAP, RECONCILIATION_GROUP_MAP, RECONCILIATION_ROW_KIND_LABEL } from '@/config/finance-reconciliation';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { ReconciliationRow } from '@/types';
import { formatCurrency } from '@/utils';

export const rowTitle = (row: ReconciliationRow) =>
  row.kind === 'item' ? (row.itemName ?? '') : RECONCILIATION_ROW_KIND_LABEL[row.kind];

const quantity = (row: ReconciliationRow) =>
  row.closingQuantity === null
    ? '—'
    : `${row.closingQuantity.toLocaleString('vi-VN')} ${row.unit ? toDisplayUnit(row.unit) : ''}`.trim();

function CauseTags({ row }: { row: ReconciliationRow }) {
  return (
    <div className="flex flex-wrap gap-1">
      {row.causes.map((c) => (
        <Tag key={`${c.cause}-${c.group}`} tone={RECONCILIATION_GROUP_MAP[c.group].tone}>
          {RECONCILIATION_CAUSE_MAP[c.cause].label}
        </Tag>
      ))}
    </div>
  );
}

const COLUMNS: Column<ReconciliationRow>[] = [
  {
    key: 'item',
    header: 'Vật tư',
    render: (r) => (
      <div className="flex flex-col">
        <span className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{rowTitle(r)}</span>
        {r.itemCode && <span className="font-mono text-xs text-slate-500">{r.itemCode}</span>}
      </div>
    ),
  },
  { key: 'quantity', header: 'Tồn', wide: true, className: MONEY_COL, render: quantity },
  { key: 'card', header: 'Giá trị kho', className: MONEY_COL, render: (r) => formatCurrency(r.cardValue) },
  { key: 'ledger', header: 'Sổ cái', className: MONEY_COL, render: (r) => formatCurrency(r.ledgerValue) },
  { key: 'difference', header: 'Lệch', className: MONEY_COL, render: (r) => formatCurrency(r.difference) },
  { key: 'causes', header: 'Nguyên nhân', render: (r) => <CauseTags row={r} /> },
];

export function ReconciliationTable({ rows, onOpen }: { rows: ReconciliationRow[]; onOpen: (row: ReconciliationRow) => void }) {
  return (
    <DataTable
      caption="Đối soát giá trị kho với sổ cái theo vật tư"
      rows={rows}
      rowKey={(r) => `${r.kind}-${r.warehouseItemId}`}
      columns={COLUMNS}
      onOpen={onOpen}
      card={(r) => (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{rowTitle(r)}</span>
          {r.itemCode && <span className="font-mono text-xs text-slate-500">{`${r.itemCode} · tồn ${quantity(r)}`}</span>}
          <div className="grid grid-cols-3 gap-2 text-xs text-slate-500">
            {[
              ['Giá trị kho', r.cardValue],
              ['Sổ cái', r.ledgerValue],
              ['Lệch', r.difference],
            ].map(([label, value]) => (
              <span key={label} className="min-w-0">
                {label}
                <span className="block font-mono tabular-nums text-slate-900 [overflow-wrap:anywhere]">{formatCurrency(value)}</span>
              </span>
            ))}
          </div>
          <CauseTags row={r} />
        </div>
      )}
    />
  );
}
