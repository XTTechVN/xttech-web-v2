'use client';

import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Select } from '@/components-remake';
import { getPricingAddons, getPricingModules, getRetailPrices } from '@/actions';
import type { PricingCycle, PricingPlan } from '@/types';
import { retailGroups } from '@/utils';
import { ListState } from '../../_components/states';
import { FREE_PLAN_CODE } from '../../_constants/platform.constants';
import { CYCLES, priceOf, priceText, limitText, retailTotal, taxOf } from './plan-data';

const LIMIT_ROWS = ['hr', 'project', 'task', 'customer', 'doc', 'accounting', 'chat', 'attendance', 'map', 'quotation_save'];
const LIMIT_NAMES: Record<string, string> = {
  hr: 'Nhân sự',
  project: 'Dự án',
  task: 'Công việc',
  customer: 'Khách hàng',
  doc: 'Dung lượng lưu trữ',
  accounting: 'Chứng từ kế toán',
  chat: 'Nhắn tin',
  attendance: 'Chấm công & Đơn từ',
  map: 'Bản đồ',
  quotation_save: 'Lưu báo giá (mỗi dự án)',
};

type Row = { key: string; name: string; cells: ReactNode[] };

// Bảng so sánh theo gói: từ 768px là bảng, điện thoại là mỗi hàng một thẻ
function Matrix({ caption, columns, rows, money = false }: { caption: string; columns: string[]; rows: Row[]; money?: boolean }) {
  // Cột tiền không được xuống dòng; 768-1023px có sidebar nên thu chữ và lề cho đủ 4 cột
  const cellClass = `px-2 py-2.5 tabular-nums text-slate-700 lg:px-4 ${money ? 'whitespace-nowrap' : ''}`;
  return (
    <>
      <div className="hidden overflow-hidden rounded-block border border-slate-200/80 md:block">
        <table className="w-full table-fixed text-sm md:max-lg:text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th scope="col" className="w-1/5 px-2 py-2 font-medium lg:w-1/3 lg:px-4">
                <span className="sr-only">Hạng mục</span>
              </th>
              {columns.map((c) => (
                <th key={c} scope="col" className="px-2 py-2 font-medium lg:px-4">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row" className="px-2 py-2.5 text-left font-medium text-slate-900 lg:px-4">
                  {r.name}
                </th>
                {r.cells.map((cell, i) => (
                  <td key={columns[i]} className={cellClass}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((r) => (
          <li key={r.key} className="rounded-block border border-slate-200 p-3">
            <p className="text-sm font-medium text-slate-900">{r.name}</p>
            <dl className="mt-2 flex flex-col gap-1">
              {r.cells.map((cell, i) => (
                <div key={columns[i]} className="flex justify-between gap-3 text-sm">
                  <dt className="flex-none text-slate-500">{columns[i]}</dt>
                  <dd className="min-w-0 text-right tabular-nums text-slate-700">{cell}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Section({ title, note, aside, children }: { title: string; note?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {note && <p className="text-xs text-slate-500">{note}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

// Bảng giá chuẩn, chỉ xem: mọi con số lấy từ dữ liệu hệ thống đang dùng để tính hạn mức
export function PriceListTab({ plans, loading, error, onRetry }: { plans: PricingPlan[]; loading: boolean; error: boolean; onRetry: () => void }) {
  const [cycle, setCycle] = useState<PricingCycle>('y1');
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const retailQ = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices });
  const addons = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });

  if (loading || modules.isLoading || retailQ.isLoading || addons.isLoading) return <ListState kind="loading" />;
  if (error || modules.isError || retailQ.isError || addons.isError)
    return <ListState kind="error" onRetry={() => [onRetry(), modules.refetch(), retailQ.refetch(), addons.refetch()]} />;

  const shown = plans.filter((p) => p.active);
  const paid = shown.filter((p) => p.code !== FREE_PLAN_CODE);
  const prices = retailQ.data ?? [];
  const retail = retailGroups(modules.data ?? [], prices);
  const names = shown.map((p) => p.name);

  const limitRows: Row[] = LIMIT_ROWS.map((key) => ({
    key,
    name: LIMIT_NAMES[key],
    cells: shown.map((p) => {
      const l = p.limits.find((x) => x.limitKey === key);
      // Có số thì tự ghép cho gọn; không có số thì dùng chữ của hệ thống (vd "Theo số nhân sự")
      if (l?.limitValue == null) return l?.label ?? 'Không giới hạn';
      return `${limitText(l.limitValue, key === 'customer' ? 'khách hàng' : l.unit)}${l.perMonth ? ' / tháng' : ''}`;
    }),
  }));
  const priceRows: Row[] = [
    ...CYCLES.map((c) => ({
      key: c.value,
      name: c.label,
      cells: shown.map((p) => {
        const tax = taxOf(p, c.value);
        return (
          <>
            {priceText(priceOf(p, c.value))}
            {!!tax && <span className="block whitespace-normal text-xs text-slate-500">Kế toán thuế <span className="whitespace-nowrap">+{priceText(tax)}</span></span>}
          </>
        );
      }),
    })),
    { key: 'first', name: 'Tháng đầu (khách mới)', cells: shown.map((p) => (p.firstMonthOffPct ? priceText((priceOf(p, 'm') * (100 - p.firstMonthOffPct)) / 100) : '—')) },
  ];
  const retailRows: Row[] = [
    ...retail.sold.map((m) => ({
      key: m.key,
      name: m.name,
      cells: paid.map((p) => priceText(prices.find((x) => x.moduleKey === m.key && x.tier === p.code && x.cycle === cycle)?.price ?? null)),
    })),
    {
      key: 'all',
      name: 'Mua lẻ tất cả',
      cells: paid.map((p) => priceText(retailTotal(prices, retail.sold.map((m) => m.key), p.code, cycle))),
    },
    { key: 'combo', name: 'Gói combo', cells: paid.map((p) => priceText(priceOf(p, cycle))) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Section title="Hạn mức từng gói" note="Số có “/ tháng” được tính lại mỗi tháng, kể từ ngày đăng ký.">
        <Matrix caption="Hạn mức từng gói" columns={names} rows={limitRows} />
      </Section>

      <Section title="Giá gói combo" note="“Kế toán thuế”: số tiền trả thêm nếu dùng kế toán có thuế.">
        <Matrix caption="Giá gói combo" money columns={names} rows={priceRows} />
      </Section>

      <Section
        title="Giá mua lẻ"
        note={`Phân hệ không mua chỉ dùng được ở mức gói Cu.${retail.gifts.length ? ` Tặng kèm: ${retail.gifts.join(', ')}.` : ''}`}
        aside={
          <div className="w-full md:w-44">
            <Select label="Chu kỳ" value={cycle} onChange={(v) => setCycle(v as PricingCycle)} options={CYCLES.map((c) => ({ value: c.value, label: c.label }))} />
          </div>
        }
      >
        <Matrix caption="Giá mua lẻ phân hệ" money columns={paid.map((p) => p.name)} rows={retailRows} />
      </Section>

      <Section title="Mua thêm hạn mức" note="Trả theo tháng, áp dụng cho mọi gói.">
        <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
          {(addons.data ?? [])
            .filter((a) => a.active)
            .map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 text-slate-900">{a.unitLabel}</span>
                <span className="flex-none tabular-nums text-slate-700">{priceText(a.priceMonth)} / tháng</span>
              </li>
            ))}
        </ul>
      </Section>
    </div>
  );
}
