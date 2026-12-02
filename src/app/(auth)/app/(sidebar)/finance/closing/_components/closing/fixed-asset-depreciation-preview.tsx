import React from 'react';
import { Alert } from '@/components';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { Tag } from '@/components-remake';
import { FIXED_ASSET_GROUP_MAP } from '@/config/finance-fixed-asset';
import type { FixedAssetDepreciationPreview } from '@/types';
import { cn } from '@/utils/cn';
import {
  dedupeIssues,
  describeIssue,
  formatAssetAmount,
  formatAssetDate,
  formatPeriodKey,
} from '@/utils/finance';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Mã TS, Tên TS (phần còn lại), Nợ / Có, Bộ phận / công trình, Khấu hao, Không được trừ, Hao mòn, Còn lại
const COLS = ['w-[9%]', '', 'w-[12%]', 'w-[14%]', ...Array<string>(4).fill('w-[11.5%]')];

export interface FixedAssetDepreciationPreviewProps {
  preview: FixedAssetDepreciationPreview;
}

/** Kết quả xem trước khấu hao kỳ: chặn, cảnh báo, tổng hợp và bảng theo từng tài sản */
export function FixedAssetDepreciationPreviewPanel({ preview }: FixedAssetDepreciationPreviewProps) {
  const blockers = dedupeIssues(preview.blockers);
  const warnings = dedupeIssues(preview.warnings);

  return (
    <div className="space-y-4">
      {blockers.map((b) => (
        <Alert key={`${b.code}-${b.message}`} variant="danger" title="Không thể chạy khấu hao kỳ này">
          {describeIssue(b)}
        </Alert>
      ))}

      {warnings.map((w) => (
        <Alert key={`${w.code}-${w.message}`} variant="warning">
          {describeIssue(w)}
        </Alert>
      ))}

      {preview.alreadyRunId && (
        <Alert variant="info" title={`Kỳ ${preview.month}/${preview.year} đã chạy khấu hao`}>
          Chứng từ hiện hành: <strong>{preview.alreadyRunVoucherNo || `#${preview.alreadyRunId}`}</strong>. Muốn chạy lại, hủy kỳ ở lịch sử bên dưới trước.
        </Alert>
      )}

      {preview.nextDuePeriod && (
        <p className="text-xs text-slate-500">
          Kỳ đến hạn kế tiếp có tài sản cần khấu hao: <strong>{formatPeriodKey(preview.nextDuePeriod)}</strong>. Ngày ghi sổ dự kiến {formatAssetDate(preview.postingDate)}.
        </p>
      )}

      <LedgerSummary
        className="grid-cols-1 sm:grid-cols-4"
        items={[
          { label: 'Số tài sản khấu hao', value: String(preview.assetCount) },
          { label: 'Tổng khấu hao kỳ', value: formatAssetAmount(preview.totalAmount), valueClassName: 'text-primary' },
          { label: 'Phần được trừ thuế', value: formatAssetAmount(preview.totalDeductible), valueClassName: 'text-emerald-700' },
          { label: 'Phần không được trừ (B4)', value: formatAssetAmount(preview.totalNonDeductible), valueClassName: 'text-amber-700' },
        ]}
      />

      <LedgerTable caption="Khấu hao kỳ theo từng tài sản" cols={COLS} tableClassName="min-w-[80rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã TS</th>
            <th className={LEDGER_CLASS.th}>Tên tài sản</th>
            <th className={LEDGER_CLASS.th}>Nợ / Có</th>
            <th className={LEDGER_CLASS.th}>Bộ phận / công trình</th>
            <th className={NUM_TH}>Khấu hao</th>
            <th className={NUM_TH}>Không được trừ</th>
            <th className={NUM_TH}>Hao mòn lũy kế</th>
            <th className={NUM_TH}>Giá trị còn lại</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {preview.lines.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-400">
                Không có tài sản nào cần khấu hao trong kỳ {preview.month}/{preview.year}.
              </td>
            </tr>
          ) : (
            preview.lines.map((line) => (
              <tr key={line.assetId} className={LEDGER_CLASS.row}>
                <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{line.assetCode}</td>
                <td className={cn(LEDGER_CLASS.td, 'min-w-44')}>
                  <span className="block font-medium text-slate-800">{line.assetName}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                    {FIXED_ASSET_GROUP_MAP[line.assetGroup]?.label ?? line.assetGroup}
                    {line.proratedDays !== null && <Tag tone="amber">{`Tính ${line.proratedDays} ngày`}</Tag>}
                    {line.isFinal && <Tag tone="violet">Kỳ cuối</Tag>}
                  </span>
                </td>
                <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap font-mono')}>
                  {line.expenseAccountCode} / {line.accumulatedAccountCode}
                </td>
                <td className={cn(LEDGER_CLASS.td, 'min-w-32')}>
                  {[line.departmentName, line.projectCode].filter(Boolean).join(' · ') || '—'}
                </td>
                <td className={cn(NUM_TD, 'font-semibold text-primary')}>{formatAssetAmount(line.amount)}</td>
                <td className={cn(NUM_TD, 'text-amber-700')}>{formatAssetAmount(line.nonDeductibleAmount)}</td>
                <td className={NUM_TD}>{formatAssetAmount(line.accumulatedAfter)}</td>
                <td className={NUM_TD}>{formatAssetAmount(line.bookValueAfter)}</td>
              </tr>
            ))
          )}
        </tbody>
      </LedgerTable>

      {preview.skipped.length > 0 && (
        <Alert variant="info" title={`${preview.skipped.length} tài sản không khấu hao trong kỳ`}>
          <ul className="list-disc pl-4">
            {preview.skipped.map((s) => (
              <li key={`${s.assetId}-${s.code}`}>
                <span className="font-mono font-bold">{s.assetCode}</span>: {describeIssue(s)}
              </li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}
