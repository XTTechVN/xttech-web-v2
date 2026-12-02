'use client';

import React from 'react';
import { Alert } from '@/components';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { ACCOUNTING_REGIME_MAP } from '@/config/finance';
import type { OverheadAllocationPreview } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

export interface OverheadAllocationPreviewPanelProps {
  preview: OverheadAllocationPreview;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Mã công trình, Tên công trình (phần còn lại), Cơ sở trực tiếp, Tỷ trọng, Được trừ, Loại trừ (B4), Tổng phân bổ
const COLS = ['w-[12%]', '', 'w-[14%]', 'w-[9%]', 'w-[14%]', 'w-[14%]', 'w-[14%]'];

export function OverheadAllocationPreviewPanel({
  preview,
}: OverheadAllocationPreviewPanelProps) {
  return (
    <div className="space-y-4">
      {preview.basisChangedMidYear && preview.basisChangeDisclosure && (
        <Alert variant="warning" title="Thuyết minh đổi tiêu thức phân bổ giữa năm">
          {preview.basisChangeDisclosure}
        </Alert>
      )}

      {preview.alreadyAllocatedRunId && (
        <Alert
          variant="info"
          title={`Kỳ ${preview.month}/${preview.year} đã thực hiện phân bổ trước đó`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span>Chứng từ hiện hành:</span>
            <strong>
              {preview.alreadyAllocatedVoucherNo || `#${preview.alreadyAllocatedRunId}`}
            </strong>
            <span>— Muốn chạy lại, vui lòng bỏ ghi sổ chứng từ phân bổ cũ trước.</span>
          </div>
        </Alert>
      )}

      {preview.isIdleCapacityToCogs && (
        <Alert
          variant="warning"
          title="Công suất nhàn rỗi — Kết chuyển thẳng sang TK 632 (VAS 02)"
        >
          Tháng {preview.month}/{preview.year} không có chi phí trực tiếp làm cơ sở phân bổ giữa các công trình. Toàn bộ chi phí sản xuất chung chưa gắn dự án sẽ kết chuyển thẳng sang Giá vốn (<strong>Nợ 632</strong>), vẫn giữ tách 2 nhóm Được trừ ({formatCurrency(preview.unallocatedToCogsDeductible)}) và Loại trừ B4 ({formatCurrency(preview.unallocatedToCogsNonDeductible)}).
        </Alert>
      )}

      <LedgerSummary
        className="grid-cols-1 sm:grid-cols-3"
        items={[
          {
            label: `Pool Chung Được trừ TNDN (${ACCOUNTING_REGIME_MAP[preview.accountingRegime]?.shortLabel})`,
            value: formatCurrency(preview.totalPoolDeductible),
            valueClassName: 'text-emerald-700',
          },
          {
            label: 'Pool Chung Loại trừ B4 (Không HĐ)',
            value: formatCurrency(preview.totalPoolNonDeductible),
            valueClassName: 'text-amber-700',
          },
          {
            label: 'Tổng Cơ sở Phân bổ trực tiếp',
            value: formatCurrency(preview.totalBaseAmount),
            valueClassName: 'text-primary',
          },
        ]}
      />

      <LedgerTable caption="Phân bổ chi phí chung theo công trình" cols={COLS} tableClassName="min-w-[72rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã công trình</th>
            <th className={LEDGER_CLASS.th}>Tên công trình</th>
            <th className={NUM_TH}>Cơ sở trực tiếp</th>
            <th className={NUM_TH}>Tỷ trọng</th>
            <th className={NUM_TH}>Phân bổ Được trừ</th>
            <th className={NUM_TH}>Phân bổ Loại trừ (B4)</th>
            <th className={NUM_TH}>Tổng phân bổ</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {preview.shares.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-slate-400">
                Không có công trình phát sinh cơ sở phân bổ trong kỳ {preview.month}/
                {preview.year}.
              </td>
            </tr>
          ) : (
            preview.shares.map((s) => (
              <tr key={s.projectId} className={LEDGER_CLASS.row}>
                <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{s.projectCode}</td>
                <td className={cn(LEDGER_CLASS.td, 'min-w-44 font-medium text-slate-800')}>{s.projectName}</td>
                <td className={NUM_TD}>{formatCurrency(s.baseAmount)}</td>
                <td className={cn(NUM_TD, 'font-semibold')}>{s.ratioPercent}%</td>
                <td className={cn(NUM_TD, 'font-semibold text-emerald-700')}>{formatCurrency(s.allocatedDeductible)}</td>
                <td className={cn(NUM_TD, 'font-semibold text-amber-700')}>{formatCurrency(s.allocatedNonDeductible)}</td>
                <td className={cn(NUM_TD, 'font-bold text-primary')}>
                  {formatCurrency(s.allocatedDeductible + s.allocatedNonDeductible)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </LedgerTable>
    </div>
  );
}
