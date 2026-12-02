'use client';

import { useMemo } from 'react';
import { Tag } from '@/components-remake';
import type { PriceListImportIssue } from '@/types';
import { cn } from '@/utils/cn';

// Lỗi / cảnh báo của tệp Excel, gom theo sheet; dòng lỗi tô đỏ kèm vị trí (dòng, cột) và thông báo
export function ImportPreviewTable({ issues }: { issues: PriceListImportIssue[] }) {
  const bySheet = useMemo(() => {
    const map = new Map<string, PriceListImportIssue[]>();
    for (const i of issues) map.set(i.sheet, [...(map.get(i.sheet) ?? []), i]);
    return Array.from(map.entries());
  }, [issues]);

  if (issues.length === 0) return <p className="text-sm text-green-800">Tệp hợp lệ, không có lỗi hay cảnh báo.</p>;

  return (
    <div className="flex flex-col gap-4">
      {bySheet.map(([sheet, list]) => (
        <div key={sheet} className="overflow-x-auto rounded-control border border-slate-200">
          <table className="w-full min-w-[30rem] text-sm">
            <caption className="bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-700">
              Sheet {sheet} ({list.length})
            </caption>
            <thead className="text-left text-xs font-semibold text-slate-600">
              <tr>
                <th scope="col" className="w-16 px-3 py-1.5 text-right">Dòng</th>
                <th scope="col" className="w-32 px-3 py-1.5">Cột</th>
                <th scope="col" className="w-24 px-3 py-1.5">Mức</th>
                <th scope="col" className="px-3 py-1.5">Thông báo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((i, idx) => (
                <tr key={`${i.code}-${i.rowIndex ?? ''}-${i.column ?? ''}-${idx}`} className={cn(i.severity === 'error' && 'bg-red-50/70')}>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{i.rowIndex ?? '–'}</td>
                  <td className="px-3 py-1.5 [overflow-wrap:anywhere]">{i.column ?? '–'}</td>
                  <td className="px-3 py-1.5">
                    <Tag tone={i.severity === 'error' ? 'red' : 'amber'}>{i.severity === 'error' ? 'Lỗi' : 'Cảnh báo'}</Tag>
                  </td>
                  <td className="px-3 py-1.5 [overflow-wrap:anywhere]">{i.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
