'use client';

import { useState } from 'react';
import { Select } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { ADDONS, CYCLES, MODULES, RETAIL, RETAIL_TIERS, priceText, type Cycle, type Plan } from './plan-data';

interface RetailRow {
  key: string;
  label: string;
  sub?: string;
  weight?: string;
  prices: string[];
  strong?: boolean;
}

const TIER_NAME: Record<(typeof RETAIL_TIERS)[number], string> = { ag: 'Ag (Starter)', au: 'Au (Pro)', pt: 'Pt (Cao nhất)' };

// Giá lẻ từng phân hệ theo chu kỳ; tổng lẻ và chênh lệch với giá trọn bộ tính từ các dòng
export function RetailTab({ plans }: { plans: Plan[] }) {
  const [cycle, setCycle] = useState<Cycle>('m');
  const totals = RETAIL_TIERS.map((t) => RETAIL[t][cycle].reduce<number>((s, v) => s + (v ?? 0), 0));
  const combos = RETAIL_TIERS.map((t) => plans.find((p) => p.tier === t)?.price[cycle] ?? 0);

  const rows: RetailRow[] = [
    ...MODULES.map((m, i) => ({
      key: m.key,
      label: m.label,
      sub: m.note,
      weight: `${m.weight}%`,
      prices: RETAIL_TIERS.map((t) => priceText(RETAIL[t][cycle][i])),
    })),
    { key: 'sum', label: 'Tổng nếu mua lẻ đủ 10 phân hệ', weight: '100%', prices: totals.map(priceText), strong: true },
    { key: 'combo', label: 'Giá trọn bộ', prices: combos.map(priceText), strong: true },
    {
      key: 'gap',
      label: 'Lẻ cao hơn trọn bộ',
      prices: totals.map((t, i) => (combos[i] ? `+${Math.round(((t - combos[i]) / combos[i]) * 100)} %` : '—')),
    },
  ];

  const columns: Column<RetailRow>[] = [
    {
      key: 'label',
      header: 'Phân hệ',
      render: (r) => (
        <span className="block min-w-0">
          <span className={`block truncate ${r.strong ? 'font-semibold' : 'font-medium'} text-slate-900`}>{r.label}</span>
          {r.sub && <span className="block truncate text-xs text-slate-500">{r.sub}</span>}
        </span>
      ),
    },
    { key: 'weight', header: 'Tỷ trọng', className: 'tabular-nums', render: (r) => r.weight ?? '' },
    ...RETAIL_TIERS.map((t, i) => ({
      key: t,
      header: TIER_NAME[t],
      className: 'tabular-nums',
      render: (r: RetailRow) => <span className={r.strong ? 'font-semibold' : undefined}>{r.prices[i]}</span>,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-xs">
        <Select label="Chu kỳ" value={cycle} onChange={(v) => setCycle(v as Cycle)} options={CYCLES.map((c) => ({ value: c.value, label: c.label }))} />
      </div>
      <DataTable
        caption="Giá lẻ từng phân hệ"
        rows={rows}
        rowKey={(r) => r.key}
        columns={columns}
        card={(r) => (
          <div className="flex min-w-0 flex-col gap-1">
            <p className={`truncate text-sm text-slate-900 ${r.strong ? 'font-semibold' : 'font-medium'}`}>{r.label}</p>
            {r.sub && <p className="truncate text-xs text-slate-500">{r.sub}</p>}
            <p className="text-xs tabular-nums text-slate-600">
              {RETAIL_TIERS.map((t, i) => `${t.toUpperCase()} ${r.prices[i]}`).join(' · ')}
            </p>
          </div>
        )}
      />
    </div>
  );
}

type Addon = (typeof ADDONS)[number];

// Gói mua thêm theo tháng, dùng chung mọi hạng gói
export function AddonsTab() {
  const columns: Column<Addon>[] = [
    { key: 'label', header: 'Phân hệ', className: 'max-w-72', render: (a) => <span className="block truncate font-medium text-slate-900">{a.label}</span> },
    { key: 'unit', header: 'Đơn vị mua thêm', render: (a) => a.unit },
    { key: 'price', header: 'Giá mỗi tháng', className: 'tabular-nums', render: (a) => priceText(a.price) },
    { key: 'effect', header: 'Tác dụng', wide: true, className: 'max-w-96', render: (a) => <span className="block truncate text-slate-600">{a.effect}</span> },
  ];
  return (
    <DataTable
      caption="Gói mua thêm"
      rows={ADDONS}
      rowKey={(a) => a.label}
      columns={columns}
      card={(a) => (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate text-sm font-medium text-slate-900">{a.label}</p>
          <p className="text-sm text-slate-700">
            {a.unit} · <span className="tabular-nums">{priceText(a.price)}</span> / tháng
          </p>
          <p className="text-xs text-slate-500">{a.effect}</p>
        </div>
      )}
    />
  );
}
