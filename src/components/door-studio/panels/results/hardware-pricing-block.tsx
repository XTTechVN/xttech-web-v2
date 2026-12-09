import React from 'react';
import type { HardwarePricingRow } from './hardware-pricing-rows';

const money = (value: number) => (value > 0 ? `${value.toLocaleString('vi-VN')} đ` : '—');

interface HardwarePricingBlockProps {
  title: string;
  description?: string;
  total: string;
  rows: HardwarePricingRow[];
  emptyText: string;
}

// Một khối theo cách tính tiền: tiêu đề, bảng dòng vật tư và tổng của khối
export const HardwarePricingBlock: React.FC<HardwarePricingBlockProps> = ({ title, description, total, rows, emptyText }) => (
  <section className="space-y-2">
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
        {title} ({rows.length})
      </h4>
      {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
    </div>

    {rows.length === 0 ? (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-slate-400">
        {emptyText}
      </div>
    ) : (
      <div className="overflow-x-auto rounded-xl border border-slate-200/80">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
              <th className="px-3 py-2.5">Tên & Mã vật tư</th>
              <th className="px-3 py-2.5">Vị trí / Thuộc gói</th>
              <th className="px-3 py-2.5">Ghi chú</th>
              <th className="px-3 py-2.5 text-center">Số lượng</th>
              <th className="px-3 py-2.5 text-right">Đơn giá</th>
              <th className="px-3 py-2.5 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.key} className="transition-colors hover:bg-slate-50/80">
                <td className="px-3 py-2.5">
                  <div className="font-semibold text-slate-900">{row.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {row.code && (
                      <span className="rounded bg-slate-100 px-1.5 font-mono font-medium text-slate-600">{row.code}</span>
                    )}
                    {row.isMissingJointCode && (
                      <span className="rounded border border-amber-200/60 bg-amber-50 px-1.5 font-semibold text-amber-700">
                        Chưa gán mã ke
                      </span>
                    )}
                    {row.jointLabel && (
                      <span className={`rounded px-1.5 font-semibold ${row.jointBadgeClass}`}>{row.jointLabel}</span>
                    )}
                    {row.brandName && <span className="font-medium text-primary">· {row.brandName}</span>}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-slate-600">{row.source}</td>
                <td className="px-3 py-2.5 text-slate-600">{row.note || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-center font-bold tabular-nums text-slate-900">
                  {row.quantity} <span className="font-normal text-slate-500">{row.unitLabel}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                  {money(row.unitPrice)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                  {row.isUncounted ? (
                    <span className="font-body text-amber-700">Đã tính ở dòng ke, không cộng thêm</span>
                  ) : (
                    <span className="whitespace-nowrap font-bold text-slate-900">{money(row.totalPrice)}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
      <span className="font-bold text-slate-800">Tổng {title.toLowerCase()} (giá vốn)</span>
      <span className="whitespace-nowrap font-mono text-sm font-bold tabular-nums text-primary">{total}</span>
    </div>
  </section>
);
