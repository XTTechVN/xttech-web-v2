'use client';

import React, { useMemo } from 'react';
import { Alert } from '@/components';
import { LedgerSummary } from '@/components/finance/shared';
import { ACCOUNTING_REGIME_MAP } from '@/config/finance';
import { OVERHEAD_BASE_LABEL_MAP } from '@/config/finance-overhead';
import type { OverheadAllocationPreview } from '@/types';
import { formatCurrency } from '@/utils';
import { getOverheadBaseKind, getOverheadRemaining, isOverheadOffsetOnly } from '@/utils/finance';
import {
  OverheadAdjustmentEditor,
  type OverheadAdjustmentControls,
  OverheadAllocatedNote,
  OverheadAppliedRules,
  OverheadCapacitySummary,
  formatPlainNumber,
  OverheadPoolTable,
  OverheadPreviewToolbar,
  OverheadShareTable,
  OverheadWarningList,
} from './overhead';

export interface OverheadAllocationPreviewPanelProps {
  preview: OverheadAllocationPreview;
  /** Có thì mã phiếu trong danh sách chứng từ nguồn bấm được */
  onOpenVoucherDetail?: (voucherId: number) => void;
  /** Điều khiển điều chỉnh tay theo công trình; vắng thì không hiện trình soạn */
  adjustments?: OverheadAdjustmentControls;
}

export function OverheadAllocationPreviewPanel({
  preview,
  onOpenVoucherDetail,
  adjustments,
}: OverheadAllocationPreviewPanelProps) {
  const poolLines = preview.poolByAccount ?? [];
  const warnings = preview.warnings ?? [];
  const appliedRules = preview.appliedRules ?? [];
  const remaining = getOverheadRemaining(preview);
  const isSupplement = preview.mode === 'supplement';
  const baseKind = getOverheadBaseKind(preview);
  const applied = adjustments?.applied;
  const projectLabels = useMemo(() => {
    const labels = new Map<number, string>();
    (applied ?? []).forEach((a) => labels.set(a.projectId, `${a.code} - ${a.name}`));
    preview.shares.forEach((s) => labels.set(s.projectId, `${s.projectCode} - ${s.projectName}`));
    return labels;
  }, [preview.shares, applied]);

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
          title={
            isSupplement
              ? `Đang xem trước phân bổ bổ sung kỳ ${preview.month}/${preview.year}`
              : `Kỳ ${preview.month}/${preview.year} đã thực hiện phân bổ trước đó`
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <span>Chứng từ hiện hành:</span>
            <strong>
              {preview.alreadyAllocatedVoucherNo || `#${preview.alreadyAllocatedRunId}`}
            </strong>
            <span>— Muốn chạy lại từ đầu, bỏ ghi sổ các phiếu phân bổ theo thứ tự ngược (phiếu bổ sung trước).</span>
          </div>
        </Alert>
      )}

      {isSupplement && (
        <p className="text-xs text-amber-700">
          Điều chỉnh tay của lần phân bổ trước không tự mang sang: hãy kiểm tra lại các công trình cần loại.
        </p>
      )}

      {preview.canExecute && isOverheadOffsetOnly(preview) && (
        <Alert variant="info" title="Chỉ lập bút toán cấn trừ">
          Tổng chi phí chung ròng bằng 0: phiếu chỉ cấn trừ giữa các tài khoản, không phân bổ vào công trình.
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

      <OverheadAllocatedNote
        allocatedDeductible={preview.alreadyAllocatedDeductible ?? 0}
        allocatedNonDeductible={preview.alreadyAllocatedNonDeductible ?? 0}
        remaining={remaining}
      />

      {warnings.length > 0 && <OverheadWarningList warnings={warnings} projectLabels={projectLabels} />}

      {appliedRules.length > 0 && <OverheadAppliedRules rules={appliedRules} />}

      <OverheadPreviewToolbar preview={preview} onOpenVoucherDetail={onOpenVoucherDetail} />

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
            label: OVERHEAD_BASE_LABEL_MAP[baseKind].total,
            value: baseKind === 'manual' ? formatPlainNumber(preview.totalBaseAmount) : formatCurrency(preview.totalBaseAmount),
            valueClassName: 'text-primary',
          },
        ]}
      />

      <OverheadCapacitySummary figures={preview} />

      {poolLines.length > 0 && <OverheadPoolTable lines={poolLines} />}

      <OverheadShareTable shares={preview.shares} month={preview.month} year={preview.year} baseKind={baseKind} />

      {adjustments?.canEdit && (
        <OverheadAdjustmentEditor
          key={adjustments.version}
          shares={preview.shares}
          controls={adjustments}
          hasRules={appliedRules.length > 0}
        />
      )}
    </div>
  );
}
