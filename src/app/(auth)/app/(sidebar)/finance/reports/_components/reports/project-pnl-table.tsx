'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { ProjectPnlDrilldownMetric, ProjectPnlRow } from '@/types';
import { cn, formatCurrency } from '@/utils';

// Công trình (phần còn lại), 8 cột tiền, Biên LN, Đã thu, 3 cột đối chiếu dự toán (lũy kế)
const COLS = ['', ...Array<string>(8).fill('w-[6.8%]'), 'w-[5%]', ...Array<string>(4).fill('w-[6.8%]')];

interface ProjectPnlTableProps {
  rows: ProjectPnlRow[];
  totalRevenue: number;
  totalCost: number;
  totalGrossProfit: number;
  totalNonDeductibleCost: number;
  onDrill: (projectId: number, metric: ProjectPnlDrilldownMetric) => void;
}

export function ProjectPnlTable({
  rows,
  totalRevenue,
  totalCost,
  totalGrossProfit,
  totalNonDeductibleCost,
  onDrill,
}: ProjectPnlTableProps) {
  const { th, td, num } = LEDGER_CLASS;
  const totalUnpostedAccrualCost = rows.reduce((sum, r) => sum + r.unpostedAccrualCost, 0);

  // Ô số bấm được để xem chứng từ tạo nên con số; số 0 thì không có gì để xem
  const renderDrillCell = (
    row: ProjectPnlRow,
    metric: ProjectPnlDrilldownMetric,
    value: number,
    colorClass?: string,
  ) => (
    <td className={cn(td, num, colorClass)}>
      {value === 0 ? (
        formatCurrency(value)
      ) : (
        <button
          type="button"
          onClick={() => onDrill(row.projectId, metric)}
          className="cursor-pointer decoration-dotted underline-offset-4 hover:underline"
          title="Bấm để xem chi tiết chứng từ"
        >
          {formatCurrency(value)}
        </button>
      )}
    </td>
  );

  return (
    <LedgerTable caption="Lãi lỗ theo công trình" cols={COLS} tableClassName="min-w-[116rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={th}>Công trình &amp; Khách hàng</th>
          <th scope="col" className={cn(th, 'text-right')}>Doanh thu</th>
          <th scope="col" className={cn(th, 'text-right')}>NVL TT</th>
          <th scope="col" className={cn(th, 'text-right')}>Nhân công</th>
          <th scope="col" className={cn(th, 'text-right')}>SX chung</th>
          <th scope="col" className={cn(th, 'text-right')}>Thuê ngoài</th>
          <th scope="col" className={cn(th, 'text-right')}>Tổng CP</th>
          <th scope="col" className={cn(th, 'text-right')}>CP không được trừ (B4)</th>
          <th scope="col" className={cn(th, 'text-right')}>Lãi/Lỗ gộp</th>
          <th scope="col" className={cn(th, 'text-right')}>Biên LN</th>
          <th scope="col" className={cn(th, 'text-right')}>Đã thu</th>
          <th scope="col" className={cn(th, 'text-right')}>Dự toán (lũy kế)</th>
          <th scope="col" className={cn(th, 'text-right')}>Chưa hạch toán (lũy kế)</th>
          <th scope="col" className={cn(th, 'text-right')}>Còn lại dự toán (lũy kế)</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={14} className="p-8 text-center text-slate-500">
              Chưa có số liệu hạch toán theo công trình trong kỳ này.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.projectId} className={LEDGER_CLASS.row}>
              <td className={cn(td, 'min-w-52')}>
                <div className="font-mono font-bold text-primary">{row.projectCode}</div>
                <div className="font-semibold text-slate-900">{row.projectName}</div>
                {row.customerName && <div className="text-xs text-slate-500">{row.customerName}</div>}
              </td>
              {renderDrillCell(row, 'revenue', row.contractRevenue, 'font-semibold text-slate-900')}
              {renderDrillCell(row, 'direct_material', row.directMaterialCost)}
              {renderDrillCell(row, 'direct_labor', row.directLaborCost)}
              {renderDrillCell(row, 'factory_overhead', row.factoryOverheadCost)}
              {renderDrillCell(row, 'subcontract', row.subcontractCost)}
              {renderDrillCell(row, 'total_cost', row.totalCost, 'font-semibold text-rose-700')}
              {renderDrillCell(row, 'non_deductible_cost', row.nonDeductibleCost, 'font-semibold text-amber-700')}
              <td className={cn(td, num, 'font-bold text-emerald-700')}>{formatCurrency(row.grossProfit)}</td>
              <td className={cn(td, 'text-right')}>
                <Tag tone={row.grossMarginPct >= 0 ? 'green' : 'red'}>{`${row.grossMarginPct.toFixed(1)}%`}</Tag>
              </td>
              {renderDrillCell(row, 'collected', row.collectedAmount)}
              <td className={cn(td, num)}>
                {row.estimatedBudgetCost !== null ? (
                  formatCurrency(row.estimatedBudgetCost)
                ) : (
                  <span className="text-slate-400">{row.hasQuotation ? '—' : 'Chưa có báo giá'}</span>
                )}
              </td>
              <td className={cn(td, num)}>{formatCurrency(row.unpostedAccrualCost)}</td>
              <td
                className={cn(
                  td,
                  num,
                  'font-semibold',
                  row.budgetVariance !== null && row.budgetVariance < 0 ? 'text-red-700' : 'text-slate-900',
                )}
              >
                {row.budgetVariance === null ? '—' : formatCurrency(row.budgetVariance)}
              </td>
            </tr>
          ))
        )}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td className={th}>TỔNG CỘNG ({rows.length} CT)</td>
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalRevenue)}</td>
          <td colSpan={4} />
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalCost)}</td>
          <td className={cn(th, num, 'font-bold text-amber-800')}>{formatCurrency(totalNonDeductibleCost)}</td>
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalGrossProfit)}</td>
          <td colSpan={3} />
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(totalUnpostedAccrualCost)}</td>
          <td />
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
