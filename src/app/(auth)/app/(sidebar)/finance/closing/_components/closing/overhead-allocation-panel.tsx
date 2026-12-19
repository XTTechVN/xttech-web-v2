'use client';

import React, { useState } from 'react';
import dayjs from 'dayjs';
import { Calculator, Eye, Play, Split } from 'lucide-react';
import { Alert, Input } from '@/components';
import { Button, ConfirmDelete, DateTimeField, Select, TabState, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { OVERHEAD_ALLOCATION_BASIS_MAP } from '@/config/finance-overhead';
import { useCan } from '@/hooks';
import { useDepreciationPreviewQuery } from '@/hooks/finance';
import { formatCurrency } from '@/utils';
import {
  formatPeriodKey,
  getOverheadBlockedText,
  getOverheadRemaining,
  hasOpenPoolLines,
  isOverheadOffsetOnly,
  toPeriodKey,
} from '@/utils/finance';
import { MONTH_LABELS } from './closing.constants';
import { deviatingRows, describeAdjustments, useOverheadAllocation } from './overhead';
import { OverheadAllocationPreviewPanel } from './overhead-allocation-preview-panel';

export interface OverheadAllocationPanelProps {
  onOpenVoucherDetail: (voucherId: number) => void;
  onAllocated?: () => void;
}

export function OverheadAllocationPanel({
  onOpenVoucherDetail,
  onAllocated,
}: OverheadAllocationPanelProps) {
  const canPost = useCan().can('finance_voucher:post');
  const now = dayjs();
  const [postingDate, setPostingDate] = useState('');
  const [description, setDescription] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const {
    year,
    month,
    changePeriod,
    preview,
    lastRun,
    loadingPreview,
    executing,
    applied,
    adjVersion,
    draftDirty,
    setDraftDirty,
    handlePreview,
    handleExecute,
  } = useOverheadAllocation(onAllocated);

  const yearOptions = [now.year() - 1, now.year(), now.year() + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));
  const monthOptions = MONTH_LABELS.map((m) => ({
    value: String(m.month),
    label: m.name,
  }));

  const confirmExecute = async () => {
    if (await handleExecute(postingDate, description)) setConfirmOpen(false);
  };

  const totalPool =
    (preview?.totalPoolDeductible ?? 0) + (preview?.totalPoolNonDeductible ?? 0);
  // Nhóm dùng cơ sở nhập tay chưa có giá trị: execute sẽ bị từ chối nên khóa nút chạy
  const manualDriverPending = (preview?.warnings ?? []).some((w) => w.code === 'MANUAL_DRIVER_PENDING');
  const isSupplement = preview?.mode === 'supplement';
  // Kỳ đã phân bổ mà còn chi phí: thay nút chạy bằng nút vào chế độ phân bổ bổ sung
  const offerSupplement =
    preview !== null &&
    !isSupplement &&
    Boolean(preview.alreadyAllocatedRunId) &&
    (getOverheadRemaining(preview) > 0 || hasOpenPoolLines(preview));
  // Đã phân bổ ở chế độ lần đầu là trạng thái bình thường, bảng xem trước đã giải thích
  const blockedText =
    preview && preview.blockedReason !== 'OVERHEAD_ALREADY_ALLOCATED'
      ? getOverheadBlockedText(preview)
      : null;
  const offsetOnly = preview !== null && isOverheadOffsetOnly(preview);
  const canExecute =
    preview?.canExecute === true &&
    (totalPool > 0 || offsetOnly) &&
    (isSupplement || !preview.alreadyAllocatedRunId) &&
    !loadingPreview &&
    !manualDriverPending;
  const unabsorbed = preview?.fixedUnabsorbedToCogs ?? 0;
  const basisMeta = preview ? OVERHEAD_ALLOCATION_BASIS_MAP[preview.allocationBasis] : undefined;

  // Cảnh báo (không chặn): kỳ còn tài sản cố định chưa khấu hao thì nên chạy khấu hao trước khi phân bổ
  const depreciationPreview = useDepreciationPreviewQuery(year, month).data;
  const hasPendingDepreciation =
    depreciationPreview !== undefined &&
    !depreciationPreview.alreadyRunId &&
    (depreciationPreview.totalAmount > 0 ||
      (depreciationPreview.nextDuePeriod !== null &&
        depreciationPreview.nextDuePeriod <= toPeriodKey(year, month)));

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4">
        <div className="flex flex-col justify-between gap-2 rounded-control border border-primary/20 bg-primary/5 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Split size={16} className="shrink-0 text-primary" />
            <span>
              Phân bổ Chi phí sản xuất chung chưa gắn công trình (<strong>TK 627*</strong> TT99 hoặc <strong>TK 154 chung</strong> TT133) sang <strong>TK 154 từng công trình</strong>, tách 2 nhóm Được trừ / B4.
            </span>
          </div>
          {basisMeta?.shortLabel && (
            <Tag tone={FINANCE_BADGE_TONE_MAP[basisMeta.variant || 'primary']} className="shrink-0 self-start sm:self-auto">
              {basisMeta.shortLabel}
            </Tag>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Select
            label="Năm tài chính"
            value={String(year)}
            onChange={(v) => changePeriod(Number(v), month)}
            options={yearOptions}
          />
          <Select
            label="Tháng phân bổ"
            value={String(month)}
            onChange={(v) => changePeriod(year, Number(v))}
            options={monthOptions}
          />
          <DateTimeField
            label="Ngày ghi sổ (Mặc định cuối tháng)"
            value={postingDate}
            onChange={setPostingDate}
          />
          <Input
            label="Diễn giải PKT phân bổ"
            placeholder={`Phân bổ CPC T${month}/${year}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2">
          <Button
            variant="outline"
            loading={loadingPreview}
            onClick={() => handlePreview(applied, 'initial')}
            icon={<Calculator size={16} />}
          >
            Xem trước Phân bổ
          </Button>
          {offerSupplement ? (
            <Button
              disabled={!canPost || loadingPreview}
              onClick={() => void handlePreview([], 'supplement')}
              icon={<Split size={16} />}
            >
              Phân bổ bổ sung
            </Button>
          ) : (
            <Button
              disabled={!canExecute || !canPost || draftDirty}
              onClick={() => setConfirmOpen(true)}
              icon={<Play size={16} />}
            >
              {isSupplement ? 'Thực thi Phân bổ bổ sung' : 'Thực thi Phân bổ 627 / 154'}
            </Button>
          )}
        </div>
      </div>

      {blockedText && (
        <Alert variant="warning" title="Chưa thể thực thi phân bổ">
          {blockedText}
        </Alert>
      )}

      {hasPendingDepreciation && (
        <Alert variant="warning" title={`Kỳ ${month}/${year} còn tài sản cố định chưa khấu hao`}>
          Khấu hao khu vực sản xuất (TK 627 / 154) là một phần chi phí chung cần phân bổ. Hãy chạy khấu hao ở mục <strong>Khấu hao TSCĐ (211 / 214)</strong>
          {depreciationPreview?.nextDuePeriod ? ` (kỳ đến hạn ${formatPeriodKey(depreciationPreview.nextDuePeriod)})` : ''} trước khi phân bổ; sau khi phân bổ xong, kỳ này sẽ không chạy khấu hao được nữa.
        </Alert>
      )}

      {lastRun?.voucherId && (
        <Alert variant="success" title={`Đã tạo chứng từ Phân bổ Chi phí chung (Lần ${lastRun.runNo})`}>
          <div className="flex flex-wrap items-center gap-2">
            <span>Chứng từ PKT phân bổ:</span>
            <button
              type="button"
              onClick={() => onOpenVoucherDetail(lastRun.voucherId!)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-control border border-emerald-300 bg-white px-2 py-0.5 font-mono font-bold text-emerald-800 hover:bg-emerald-100 lg:min-h-0"
            >
              <Eye size={12} />
              {lastRun.voucherNo || `#${lastRun.voucherId}`}
            </button>
          </div>
        </Alert>
      )}

      <TabState loading={loadingPreview && !preview} empty={false} emptyText="">
        {preview && (
          <OverheadAllocationPreviewPanel
            preview={preview}
            onOpenVoucherDetail={onOpenVoucherDetail}
            adjustments={{
              canEdit: canPost,
              applied,
              version: adjVersion,
              applying: loadingPreview,
              onApply: (rows) => void handlePreview(deviatingRows(rows)),
              onReset: () => void handlePreview([]),
              onDirtyChange: setDraftDirty,
            }}
          />
        )}
      </TabState>

      <ConfirmDelete
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        tone="primary"
        warning=""
        confirmLabel={isSupplement ? 'Thực thi bổ sung' : 'Thực thi Phân bổ'}
        title={`Xác nhận Phân bổ ${isSupplement ? 'bổ sung ' : ''}Chi phí chung Tháng ${month}/${year}`}
        pending={executing}
        onConfirm={confirmExecute}
      >
        {offsetOnly
          ? 'Hệ thống sẽ sinh 1 chứng từ Tổng hợp (PB) chỉ lập bút toán cấn trừ, không phân bổ vào công trình.'
          : `${describeAdjustments(applied)}Hệ thống sẽ sinh 1 chứng từ Tổng hợp (PB) phân bổ ${formatCurrency(totalPool)} chi phí sản xuất chung${isSupplement ? ' còn lại' : ''} theo tiêu thức năm tài chính, giữ nguyên phân tách chi phí Được trừ và B4.${unabsorbed > 0 ? ` Trong đó ${formatCurrency(unabsorbed)} định phí chưa hấp thụ ghi Nợ 632.` : ''}`}
      </ConfirmDelete>
    </div>
  );
}
