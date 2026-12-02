'use client';

import React, { useMemo } from 'react';
import { Search } from 'lucide-react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { StatutoryFormCode, StatutoryIndicatorItem } from '@/types';
import { cn, formatCurrency } from '@/utils';

export interface BctcStatementTableProps {
  formCode: StatutoryFormCode;
  indicators: StatutoryIndicatorItem[];
  hideZeroRows: boolean;
  onDrilldown: (item: StatutoryIndicatorItem) => void;
}

const DRILL_BUTTON =
  'inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-control bg-primary/10 px-2.5 text-xs font-medium text-primary active:bg-primary/20 md:hover:bg-primary/20';

function DrillButton({
  item,
  onDrilldown,
  iconOnly,
}: {
  item: StatutoryIndicatorItem;
  onDrilldown: (item: StatutoryIndicatorItem) => void;
  iconOnly?: boolean;
}) {
  if (!item.hasDrilldown) return <span className="text-slate-300">---</span>;
  return (
    <button
      type="button"
      aria-label={`Truy vết chỉ tiêu ${item.code}`}
      onClick={() => onDrilldown(item)}
      className={DRILL_BUTTON}
    >
      <Search size={12} />
      {!iconOnly && 'Xem'}
    </button>
  );
}

export function BctcStatementTable({
  formCode,
  indicators,
  hideZeroRows,
  onDrilldown,
}: BctcStatementTableProps) {
  const isCdtk = formCode === 'CDTK';
  const isB09 = formCode === 'B09_DN';
  const { th, td, num } = LEDGER_CLASS;

  const visibleRows = useMemo(() => {
    if (!hideZeroRows || isCdtk || isB09) return indicators;
    return indicators.filter(
      (ind) => ind.isBold || ind.value !== 0 || (ind.priorValue ?? 0) !== 0,
    );
  }, [hideZeroRows, indicators, isB09, isCdtk]);

  if (isCdtk) {
    return (
      <LedgerTable caption="Bảng cân đối tài khoản" tableClassName="min-w-4xl">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th scope="col" className={cn(th, 'w-24')}>Mã TK</th>
            <th scope="col" className={cn(th, 'min-w-50')}>Tên tài khoản</th>
            <th scope="col" className={cn(th, 'text-right')}>Đầu kỳ Nợ</th>
            <th scope="col" className={cn(th, 'text-right')}>Đầu kỳ Có</th>
            <th scope="col" className={cn(th, 'text-right')}>Phát sinh Nợ</th>
            <th scope="col" className={cn(th, 'text-right')}>Phát sinh Có</th>
            <th scope="col" className={cn(th, 'text-right')}>Cuối kỳ Nợ</th>
            <th scope="col" className={cn(th, 'text-right')}>Cuối kỳ Có</th>
            <th scope="col" className={cn(th, 'w-16 text-center')}>Truy vết</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {visibleRows.map((ind) => (
            <tr key={ind.code} className={cn(LEDGER_CLASS.row, ind.isBold && 'bg-primary/5 font-bold')}>
              <td className={cn(td, 'font-mono font-bold text-primary')}>{ind.code}</td>
              <td className={cn(td, 'text-slate-900')}>{ind.label}</td>
              <td className={cn(td, num)}>{formatCurrency(ind.openingDebit ?? 0)}</td>
              <td className={cn(td, num)}>{formatCurrency(ind.openingCredit ?? 0)}</td>
              <td className={cn(td, num)}>{formatCurrency(ind.periodDebit ?? 0)}</td>
              <td className={cn(td, num)}>{formatCurrency(ind.periodCredit ?? 0)}</td>
              <td className={cn(td, num, 'font-semibold text-primary')}>
                {formatCurrency(ind.closingDebit ?? 0)}
              </td>
              <td className={cn(td, num, 'font-semibold text-slate-900')}>
                {formatCurrency(ind.closingCredit ?? 0)}
              </td>
              <td className={cn(td, 'text-center')}>
                <DrillButton item={ind} onDrilldown={onDrilldown} iconOnly />
              </td>
            </tr>
          ))}
        </tbody>
      </LedgerTable>
    );
  }

  return (
    <LedgerTable caption="Chỉ tiêu báo cáo tài chính" tableClassName="min-w-4xl">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          {isB09 ? (
            <th scope="col" className={cn(th, 'w-44')}>Mục / Phần</th>
          ) : (
            <th scope="col" className={cn(th, 'w-16 text-center')}>STT</th>
          )}
          <th scope="col" className={th}>Chỉ tiêu</th>
          <th scope="col" className={cn(th, 'w-24 text-center')}>Mã số</th>
          <th scope="col" className={cn(th, 'w-44 text-right')}>Kỳ này / Số cuối năm</th>
          {!isB09 && <th scope="col" className={cn(th, 'w-44 text-right')}>Đầu năm / Năm trước</th>}
          <th scope="col" className={cn(th, 'w-32 text-center')}>Nguồn</th>
          <th scope="col" className={cn(th, 'w-20 text-center')}>Truy vết</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {visibleRows.map((ind) => (
          <tr
            key={`${ind.section || ''}-${ind.code}`}
            className={cn(LEDGER_CLASS.row, ind.isBold && 'bg-slate-50/90 font-semibold')}
          >
            {isB09 ? (
              <td className={cn(td, 'text-xs font-semibold text-primary')}>{ind.section || '---'}</td>
            ) : (
              <td className={cn(td, 'text-center text-slate-500')}>{ind.lineNo || ''}</td>
            )}
            <td className={td}>
              <div className={cn(ind.isBold ? 'font-bold text-slate-900' : 'text-slate-800')}>
                {ind.label}
              </div>
              {(ind.note || ind.formulaNote) && (
                <div className="mt-0.5 text-xs font-normal text-slate-500">
                  {ind.note || ind.formulaNote}
                </div>
              )}
            </td>
            <td className={cn(td, 'text-center font-mono font-bold text-primary')}>{ind.code}</td>
            <td className={cn(td, 'text-right')}>
              {ind.hasDrilldown ? (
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
            </td>
            {!isB09 && (
              <td className={cn(td, num)}>{formatCurrency(ind.priorValue ?? 0)}</td>
            )}
            <td className={cn(td, 'text-center')}>
              <Tag tone={ind.sourceKind === 'manual_input' ? 'amber' : 'blue'}>
                {ind.sourceKind === 'manual_input' ? 'Nhập tay' : 'Tự động'}
              </Tag>
            </td>
            <td className={cn(td, 'text-center')}>
              <DrillButton item={ind} onDrilldown={onDrilldown} />
            </td>
          </tr>
        ))}
      </tbody>
    </LedgerTable>
  );
}
