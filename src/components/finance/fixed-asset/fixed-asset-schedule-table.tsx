import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { Tag } from '@/components-remake';
import type { FixedAssetScheduleRow } from '@/types';
import { formatAssetAmount, formatPeriod } from '@/utils/finance';
import { cn } from '@/utils/cn';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Kỳ, Khấu hao, [Không được trừ], Hao mòn lũy kế, Giá trị còn lại, Tình trạng (phần còn lại)
const COLS = ['w-[12%]', 'w-[17%]', 'w-[17%]', 'w-[17%]', ''];
const COLS_WITH_NON_DEDUCTIBLE = ['w-[12%]', 'w-[15%]', 'w-[15%]', 'w-[15%]', 'w-[15%]', ''];

interface Props {
  rows: FixedAssetScheduleRow[];
  caption: string;
}

/** Lịch khấu hao theo tháng: dòng đã ghi sổ và dòng dự kiến; cuộn trong khung cao 24rem */
export function FixedAssetScheduleTable({ rows, caption }: Props) {
  const hasNonDeductible = rows.some((r) => r.nonDeductibleAmount > 0);
  return (
    <div className="max-h-96 overflow-y-auto rounded-block border border-slate-200/80">
      <LedgerTable
        caption={caption}
        className="rounded-none border-0"
        cols={hasNonDeductible ? COLS_WITH_NON_DEDUCTIBLE : COLS}
        tableClassName="min-w-[40rem]"
      >
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Kỳ</th>
            <th className={NUM_TH}>Khấu hao</th>
            {hasNonDeductible && <th className={NUM_TH}>Không được trừ</th>}
            <th className={NUM_TH}>Hao mòn lũy kế</th>
            <th className={NUM_TH}>Giá trị còn lại</th>
            <th className={LEDGER_CLASS.th}>Tình trạng</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {rows.map((row) => (
            <tr key={`${row.fiscalYear}-${row.periodMonth}`} className={LEDGER_CLASS.row}>
              <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap font-mono text-slate-800')}>
                {formatPeriod(row.fiscalYear, row.periodMonth)}
              </td>
              <td className={cn(NUM_TD, 'font-semibold text-slate-900')}>{formatAssetAmount(row.amount)}</td>
              {hasNonDeductible && (
                <td className={cn(NUM_TD, 'text-amber-700')}>{formatAssetAmount(row.nonDeductibleAmount)}</td>
              )}
              <td className={NUM_TD}>{formatAssetAmount(row.accumulatedAfter)}</td>
              <td className={NUM_TD}>{formatAssetAmount(row.bookValueAfter)}</td>
              <td className={LEDGER_CLASS.td}>
                {row.state === 'posted' ? (
                  <Tag tone="green">{row.voucherNo ? `Đã ghi sổ ${row.voucherNo}` : 'Đã ghi sổ'}</Tag>
                ) : (
                  <Tag tone="slate">Dự kiến</Tag>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </LedgerTable>
    </div>
  );
}
