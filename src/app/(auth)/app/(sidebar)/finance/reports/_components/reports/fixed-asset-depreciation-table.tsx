import React from 'react';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FIXED_ASSET_GROUP_MAP } from '@/config/finance-fixed-asset';
import type { FixedAssetDepreciationReport } from '@/types';
import { cn } from '@/utils/cn';
import { formatAssetAmount, formatPeriod } from '@/utils/finance';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
const CODE_COL = 'sticky left-0 z-10 bg-white';

interface Props {
  report: FixedAssetDepreciationReport;
  onOpenAsset: (assetId: number) => void;
}

/** Bảng tính khấu hao theo tháng: mỗi tài sản một dòng, mỗi kỳ một cột; cột mã cố định khi cuộn ngang */
export function FixedAssetDepreciationTable({ report, onOpenAsset }: Props) {
  return (
    <LedgerTable caption="Bảng tính khấu hao tài sản cố định theo tháng" tableClassName="min-w-max">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th className={cn(LEDGER_CLASS.th, CODE_COL, 'bg-slate-50')}>Mã TS</th>
          <th className={LEDGER_CLASS.th}>Tên tài sản</th>
          {report.periods.map((p) => (
            <th key={`${p.year}-${p.month}`} className={NUM_TH}>
              {formatPeriod(p.year, p.month)}
            </th>
          ))}
          <th className={NUM_TH}>Tổng cộng</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {report.rows.length === 0 ? (
          <tr>
            <td colSpan={report.periods.length + 3} className="p-8 text-center text-slate-400">
              Không có khấu hao trong các kỳ đã chọn.
            </td>
          </tr>
        ) : (
          report.rows.map((row) => (
            <tr
              key={row.assetId}
              tabIndex={0}
              onClick={() => onOpenAsset(row.assetId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onOpenAsset(row.assetId);
              }}
              className={cn(LEDGER_CLASS.row, 'cursor-pointer')}
            >
              <td className={cn(LEDGER_CLASS.td, CODE_COL, 'font-mono font-bold text-primary')}>{row.assetCode}</td>
              <td className={cn(LEDGER_CLASS.td, 'min-w-44')}>
                <span className="block font-medium text-slate-800">{row.assetName}</span>
                <span className="block text-xs text-slate-500">
                  {FIXED_ASSET_GROUP_MAP[row.assetGroup]?.label ?? row.assetGroup}
                </span>
              </td>
              {row.amounts.map((amount, index) => (
                <td key={report.periods[index] ? `${report.periods[index].year}-${report.periods[index].month}` : index} className={NUM_TD}>
                  {amount === 0 ? '—' : formatAssetAmount(amount)}
                </td>
              ))}
              <td className={cn(NUM_TD, 'font-semibold text-slate-900')}>{formatAssetAmount(row.total)}</td>
            </tr>
          ))
        )}
      </tbody>
      {report.rows.length > 0 && (
        <tfoot>
          <tr className={LEDGER_CLASS.foot}>
            <td className={cn(LEDGER_CLASS.td, CODE_COL, 'bg-slate-50')}>Tổng</td>
            <td className={LEDGER_CLASS.td} />
            {report.columnTotals.map((total, index) => (
              <td key={report.periods[index] ? `${report.periods[index].year}-${report.periods[index].month}` : index} className={NUM_TD}>
                {formatAssetAmount(total)}
              </td>
            ))}
            <td className={NUM_TD}>{formatAssetAmount(report.grandTotal)}</td>
          </tr>
        </tfoot>
      )}
    </LedgerTable>
  );
}
