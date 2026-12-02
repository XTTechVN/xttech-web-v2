import { Alert } from '@/components';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { FixedAssetDisposalPreview } from '@/types';
import { cn } from '@/utils/cn';
import { dedupeIssues, describeIssue, formatAssetAmount } from '@/utils/finance';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Nợ, Có, Số tiền, Diễn giải (phần còn lại)
const COLS = ['w-[14%]', 'w-[14%]', 'w-[24%]', ''];

function Metric({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={cn('font-mono text-sm font-semibold tabular-nums text-slate-900', className)}>{value}</dd>
    </div>
  );
}

/** Kết quả xem trước thanh lý: số liệu, lãi lỗ, bút toán dự kiến, chặn và cảnh báo */
export function FixedAssetDisposePreview({ preview }: { preview: FixedAssetDisposalPreview }) {
  const blockers = dedupeIssues(preview.blockers);
  const warnings = dedupeIssues(preview.warnings);
  const isLoss = preview.gainLoss < 0;

  return (
    <div className="space-y-3">
      {blockers.map((b) => (
        <Alert key={`${b.code}-${b.message}`} variant="danger">
          {describeIssue(b)}
        </Alert>
      ))}
      {warnings.map((w) => (
        <Alert key={`${w.code}-${w.message}`} variant="warning">
          {describeIssue(w)}
        </Alert>
      ))}

      <dl className="grid grid-cols-2 gap-3 rounded-control border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4">
        <Metric label="Khấu hao tháng thanh lý" value={formatAssetAmount(preview.finalMonthDepreciation)} />
        <Metric label="Hao mòn lũy kế" value={formatAssetAmount(preview.accumulatedAtDisposal)} />
        <Metric label="Giá trị còn lại" value={formatAssetAmount(preview.bookValueAtDisposal)} />
        <Metric
          label={isLoss ? 'Lỗ thanh lý' : 'Lãi thanh lý'}
          value={formatAssetAmount(Math.abs(preview.gainLoss))}
          className={isLoss ? 'text-red-700' : 'text-emerald-700'}
        />
      </dl>

      <LedgerTable caption="Bút toán thanh lý dự kiến" cols={COLS} tableClassName="min-w-[36rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Nợ</th>
            <th className={LEDGER_CLASS.th}>Có</th>
            <th className={NUM_TH}>Số tiền</th>
            <th className={LEDGER_CLASS.th}>Diễn giải</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {preview.lines.map((line, index) => (
            <tr key={`${line.debitAccountCode}-${line.creditAccountCode}-${index}`} className={LEDGER_CLASS.row}>
              <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{line.debitAccountCode ?? '—'}</td>
              <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{line.creditAccountCode ?? '—'}</td>
              <td className={NUM_TD}>{formatAssetAmount(line.amount)}</td>
              <td className={cn(LEDGER_CLASS.td, 'min-w-40')}>{line.description}</td>
            </tr>
          ))}
        </tbody>
      </LedgerTable>
    </div>
  );
}
