'use client';

import { useMemo } from 'react';
import { DataTable, Tag, type Column } from '@/components-remake';
import { PriceFlags, formatRange } from '@/components/supplier-price';
import { SUPPLIER_PRICE_STATUS_MAP } from '@/config';
import type { SupplierPriceListBrief } from '@/types';

const StatusTag = ({ row }: { row: SupplierPriceListBrief }) => (
  <Tag tone={SUPPLIER_PRICE_STATUS_MAP[row.status].tone}>{SUPPLIER_PRICE_STATUS_MAP[row.status].label}</Tag>
);

const COLUMNS: Column<SupplierPriceListBrief>[] = [
  {
    key: 'name',
    header: 'Bảng giá',
    className: 'max-w-0',
    render: (r) => (
      <div className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-900" title={r.name}>
          {r.name}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <Tag tone="blue">{r.code}</Tag>
          <Tag tone="violet">{`v${r.version}`}</Tag>
        </span>
      </div>
    ),
  },
  { key: 'status', header: 'Trạng thái', className: 'w-36', render: (r) => <StatusTag row={r} /> },
  { key: 'effective', header: 'Hiệu lực', className: 'w-48 whitespace-nowrap tabular-nums', wide: true, render: (r) => formatRange(r.effectiveFrom, r.effectiveTo) },
  {
    key: 'flags',
    header: 'Đã gồm',
    className: 'w-64',
    wide: true,
    render: (r) => <PriceFlags includesVat={r.includesVat} includesShipping={r.includesShipping} includesInstallation={r.includesInstallation} />,
  },
  { key: 'items', header: 'Số mục', className: 'w-24 text-right font-mono tabular-nums', render: (r) => r.itemCount },
];

interface Props {
  rows: SupplierPriceListBrief[];
  onOpen: (row: SupplierPriceListBrief) => void;
}

// Nhóm theo nhà cung cấp: mỗi NCC một bảng (bảng từ 1024px, thẻ nhỏ hơn)
export function PriceListList({ rows, onOpen }: Props) {
  const groups = useMemo(() => {
    const map = new Map<number, { name: string; rows: SupplierPriceListBrief[] }>();
    for (const r of rows) {
      const g = map.get(r.supplierId) ?? { name: r.supplier?.name ?? 'Chưa rõ nhà cung cấp', rows: [] };
      g.rows.push(r);
      map.set(r.supplierId, g);
    }
    return Array.from(map.entries());
  }, [rows]);

  return (
    <div className="flex flex-col gap-5">
      {groups.map(([supplierId, g]) => (
        <section key={supplierId} aria-label={g.name} className="flex flex-col gap-2">
          <h3 className="px-1 text-sm font-semibold text-slate-700">{g.name}</h3>
          <DataTable
            caption={`Bảng giá của ${g.name}. Bấm vào một dòng để xem chi tiết.`}
            rows={g.rows}
            rowKey={(r) => r.id}
            columns={COLUMNS}
            onOpen={onOpen}
            card={(r) => (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{r.name}</p>
                  <span className="flex-none">
                    <StatusTag row={r} />
                  </span>
                </div>
                <p className="flex flex-wrap items-center gap-1.5">
                  <Tag tone="blue">{r.code}</Tag>
                  <Tag tone="violet">{`v${r.version}`}</Tag>
                </p>
                <p className="text-xs text-slate-500">
                  {formatRange(r.effectiveFrom, r.effectiveTo)} · {r.itemCount} mục
                </p>
              </div>
            )}
          />
        </section>
      ))}
    </div>
  );
}
