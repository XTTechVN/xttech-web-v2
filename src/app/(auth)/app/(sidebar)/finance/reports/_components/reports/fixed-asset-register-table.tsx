import React from 'react';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { FixedAssetStatusTag } from '@/components/finance/fixed-asset';
import { FIXED_ASSET_GROUP_MAP } from '@/config/finance-fixed-asset';
import type { FixedAssetRegisterReport } from '@/types';
import { cn } from '@/utils/cn';
import { formatAssetAmount, formatAssetDate } from '@/utils/finance';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Mã TS, Tên TS (phần còn lại), Nhóm, Ngày đưa vào SD, Nguyên giá, Hao mòn, Còn lại, Trạng thái
const COLS = ['w-[9%]', '', 'w-[11%]', 'w-[10%]', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[11%]'];

interface Props {
  report: FixedAssetRegisterReport;
  onOpenAsset: (assetId: number) => void;
}

/** Sổ TSCĐ theo ngày chốt: bảng cuộn ngang ở điện thoại, bấm dòng để xem chi tiết */
export function FixedAssetRegisterTable({ report, onOpenAsset }: Props) {
  return (
    <div className="space-y-3">
      <LedgerSummary
        className="grid-cols-1 sm:grid-cols-3"
        items={[
          { label: 'Tổng nguyên giá', value: formatAssetAmount(report.totals.originalCost) },
          { label: 'Hao mòn lũy kế', value: formatAssetAmount(report.totals.accumulated), valueClassName: 'text-amber-700' },
          { label: 'Giá trị còn lại', value: formatAssetAmount(report.totals.bookValue), valueClassName: 'text-primary' },
        ]}
      />

      <LedgerTable caption="Sổ tài sản cố định" cols={COLS} tableClassName="min-w-[72rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã TS</th>
            <th className={LEDGER_CLASS.th}>Tên tài sản</th>
            <th className={LEDGER_CLASS.th}>Nhóm</th>
            <th className={LEDGER_CLASS.th}>Ngày đưa vào SD</th>
            <th className={NUM_TH}>Nguyên giá</th>
            <th className={NUM_TH}>Hao mòn lũy kế</th>
            <th className={NUM_TH}>Giá trị còn lại</th>
            <th className={LEDGER_CLASS.th}>Trạng thái</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {report.rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-400">
                Không có tài sản cố định nào tại ngày {formatAssetDate(report.asOfDate)}.
              </td>
            </tr>
          ) : (
            report.rows.map((row) => (
              <tr
                key={row.id}
                tabIndex={0}
                onClick={() => onOpenAsset(row.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onOpenAsset(row.id);
                }}
                className={cn(LEDGER_CLASS.row, 'cursor-pointer')}
              >
                <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-primary')}>{row.code}</td>
                <td className={cn(LEDGER_CLASS.td, 'min-w-44 font-medium text-slate-800')}>{row.name}</td>
                <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap')}>
                  {FIXED_ASSET_GROUP_MAP[row.assetGroup]?.label ?? row.assetGroup}
                </td>
                <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap')}>{formatAssetDate(row.inServiceDate)}</td>
                <td className={NUM_TD}>{formatAssetAmount(row.originalCost)}</td>
                <td className={NUM_TD}>{formatAssetAmount(row.accumulatedAsOf)}</td>
                <td className={cn(NUM_TD, 'font-semibold text-slate-900')}>{formatAssetAmount(row.bookValueAsOf)}</td>
                <td className={LEDGER_CLASS.td}>{row.status ? <FixedAssetStatusTag status={row.status} /> : '—'}</td>
              </tr>
            ))
          )}
        </tbody>
        {report.rows.length > 0 && (
          <tfoot>
            <tr className={LEDGER_CLASS.foot}>
              <td className={LEDGER_CLASS.td} colSpan={4}>
                Tổng cộng
              </td>
              <td className={NUM_TD}>{formatAssetAmount(report.totals.originalCost)}</td>
              <td className={NUM_TD}>{formatAssetAmount(report.totals.accumulated)}</td>
              <td className={NUM_TD}>{formatAssetAmount(report.totals.bookValue)}</td>
              <td className={LEDGER_CLASS.td} />
            </tr>
          </tfoot>
        )}
      </LedgerTable>

      {report.costIsCurrent && (
        <p className="text-xs text-slate-500">
          Nguyên giá lấy theo số liệu hiện hành; số liệu tại ngày quá khứ chỉ đúng khi chưa có điều chỉnh sau ngày đó.
        </p>
      )}
    </div>
  );
}
