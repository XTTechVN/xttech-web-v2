'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { CurrencyInput } from '@/components';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { StatutoryIndicatorItem } from '@/types';
import { cn, formatCurrency } from '@/utils';

export interface TaxDeclarationTableProps {
  indicators: StatutoryIndicatorItem[];
  manualOverrides: Record<string, number>;
  isLockedFiled: boolean;
  onChangeOverride: (code: string, value: number) => void;
  onDrilldown: (item: StatutoryIndicatorItem) => void;
}

const DRILL_BUTTON =
  'inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-control bg-primary/10 px-2.5 text-xs font-medium text-primary active:bg-primary/20 md:hover:bg-primary/20';

export function TaxDeclarationTable({
  indicators,
  manualOverrides,
  isLockedFiled,
  onChangeOverride,
  onDrilldown,
}: TaxDeclarationTableProps) {
  const { th, td } = LEDGER_CLASS;

  return (
    <LedgerTable caption="Các chỉ tiêu của tờ khai thuế" tableClassName="min-w-3xl">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={cn(th, 'w-28')}>Mã CT</th>
          <th scope="col" className={th}>Tên chỉ tiêu</th>
          <th scope="col" className={cn(th, 'w-36 text-center')}>Nguồn</th>
          <th scope="col" className={cn(th, 'w-52 text-right')}>Giá trị (VNĐ)</th>
          <th scope="col" className={cn(th, 'w-24 text-center')}>Truy vết</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {indicators.map((ind) => {
          const autoValue = ind.autoValue ?? 0;
          // Ô nhập chỉ chứa phần nhập tay, để tính lại không cộng hai lần phần tự động
          const inputVal = manualOverrides[ind.code] ?? ind.value - autoValue;
          return (
            <tr
              key={`${ind.section || ''}-${ind.code}`}
              className={cn(LEDGER_CLASS.row, ind.isBold && 'bg-slate-50 font-semibold')}
            >
              <td className={cn(td, 'font-mono font-bold text-primary')}>
                <div>[{ind.code}]</div>
                {ind.section && (
                  <div className="text-[10px] font-normal text-slate-500">{ind.section}</div>
                )}
              </td>
              <td className={td}>
                <div
                  className={cn(
                    ind.isBold ? 'font-bold text-slate-900' : 'font-medium text-slate-900',
                  )}
                >
                  {ind.label}
                </div>
                {(ind.note || ind.formulaNote) && (
                  <div className="mt-0.5 text-xs font-normal text-slate-500">
                    {ind.note || ind.formulaNote}
                  </div>
                )}
              </td>
              <td className={cn(td, 'text-center')}>
                <Tag tone={autoValue > 0 || ind.sourceKind !== 'manual_input' ? 'blue' : 'amber'}>
                  {autoValue > 0 ? 'Tự động + nhập tay' : ind.sourceKind === 'manual_input' ? 'Nhập tay' : 'Tự động tính'}
                </Tag>
              </td>
              <td className={cn(td, 'text-right')}>
                {ind.editable && !isLockedFiled ? (
                  <CurrencyInput
                    value={inputVal || ''}
                    className="h-8 text-xs font-mono tabular-nums text-right"
                    onChange={(val) => onChangeOverride(ind.code, val)}
                  />
                ) : ind.hasDrilldown ? (
                  <button
                    type="button"
                    onClick={() => onDrilldown(ind)}
                    className="cursor-pointer font-mono font-bold tabular-nums text-primary hover:underline"
                  >
                    {formatCurrency(ind.value)}
                  </button>
                ) : (
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrency(ind.value)}
                  </span>
                )}
                {autoValue > 0 && (
                  <div className="mt-1 text-xs font-normal tabular-nums text-slate-500">
                    Từ hóa đơn trả hàng: {formatCurrency(autoValue)}. Tổng [{ind.code}]: {formatCurrency(ind.value)}
                  </div>
                )}
              </td>
              <td className={cn(td, 'text-center')}>
                {ind.hasDrilldown ? (
                  <button type="button" onClick={() => onDrilldown(ind)} className={DRILL_BUTTON}>
                    <Search size={12} />
                    Xem
                  </button>
                ) : (
                  <span className="text-slate-300">---</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </LedgerTable>
  );
}
