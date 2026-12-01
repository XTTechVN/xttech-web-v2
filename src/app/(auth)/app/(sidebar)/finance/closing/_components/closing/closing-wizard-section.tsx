'use client';

import React, { useState } from 'react';
import dayjs from 'dayjs';
import { BookCheck, Calculator, Eye, Play } from 'lucide-react';
import { Alert, Checkbox, Input } from '@/components';
import { Button, ConfirmDelete, DateTimeField, Select, TabState, Tag } from '@/components-remake';
import { executeClosing, getClosingPreview } from '@/actions';
import { CitEstimateCard } from '@/components/finance/shared';
import { useCan } from '@/hooks';
import type { ClosingExecuteResponse, ClosingPreview } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { ClosingPreviewPanel } from './closing-preview-panel';
import { MONTH_LABELS } from './closing.constants';

interface ClosingWizardSectionProps {
  onOpenVoucherDetail: (voucherId: number) => void;
  onClosingExecuted?: () => void;
}

export function ClosingWizardSection({
  onOpenVoucherDetail,
  onClosingExecuted,
}: ClosingWizardSectionProps) {
  const canPost = useCan().can('finance_voucher:post');
  const now = dayjs();
  const [year, setYear] = useState<number>(now.year());
  const [month, setMonth] = useState<number>(now.month() + 1);
  const [postingDate, setPostingDate] = useState('');
  const [description, setDescription] = useState('');
  const [autoPost, setAutoPost] = useState(true);
  const [preview, setPreview] = useState<ClosingPreview | null>(null);
  const [lastResult, setLastResult] = useState<ClosingExecuteResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const closingCode = `KC-${year}-${String(month).padStart(2, '0')}`;

  const yearOptions = [now.year() - 1, now.year(), now.year() + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));

  const monthOptions = MONTH_LABELS.map((m) => ({
    value: String(m.month),
    label: m.name,
  }));

  const handlePreview = async () => {
    setLoadingPreview(true);
    setLastResult(null);
    try {
      const res = await getClosingPreview({ year, month });
      setPreview(res);
    } catch (err) {
      showErrorToast(err, 'Không thể tính toán xem trước kết chuyển cuối kỳ');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeClosing({
        year,
        month,
        postingDate: postingDate || undefined,
        description: description.trim() || undefined,
        autoPost,
      });
      setLastResult(res);
      setConfirmOpen(false);
      showSuccessToast(
        res.message || `Đã kết chuyển ${closingCode} (${res.closedCount} chứng từ)`,
      );
      await handlePreview();
      onClosingExecuted?.();
    } catch (err) {
      showErrorToast(err, 'Không thể thực hiện kết chuyển 911 → 4212');
    } finally {
      setExecuting(false);
    }
  };

  const citMetrics = preview ?? lastResult;

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4">
        <div className="flex flex-col justify-between gap-2 rounded-control border border-primary/20 bg-primary/5 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <BookCheck size={16} className="shrink-0 text-primary" />
            <span>
              Quy trình Kết chuyển Hợp nhất Sổ Tài chính (<strong>911 → 4212</strong>): tổng hợp
              toàn bộ doanh thu &amp; chi phí trong kỳ, phân tách tính hợp lệ thuế TNDN (B4).
            </span>
          </div>
          <Tag tone="teal" className="shrink-0 self-start sm:self-auto">{`Mã kỳ: ${closingCode}`}</Tag>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Select label="Năm tài chính" value={String(year)} onChange={(v) => setYear(Number(v))} options={yearOptions} />
          <Select label="Tháng kết chuyển" value={String(month)} onChange={(v) => setMonth(Number(v))} options={monthOptions} />
          <DateTimeField label="Ngày ghi sổ (Mặc định cuối tháng)" value={postingDate} onChange={setPostingDate} />
          <Input label="Diễn giải tùy chỉnh" placeholder={`Kết chuyển KQKD T${month}/${year}`} value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-2 sm:flex-row sm:items-center">
          <Checkbox
            label="Tự động Ghi sổ cái (Post GL) ngay sau khi sinh chứng từ kết chuyển"
            checked={autoPost}
            onChange={(e) => setAutoPost(e.target.checked)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" loading={loadingPreview} onClick={handlePreview} icon={<Calculator size={16} />}>
              Xem trước Kết chuyển
            </Button>
            <Button
              disabled={
                !canPost ||
                Boolean(preview?.isPeriodLocked) ||
                Boolean(preview?.hasUnallocatedOverhead) ||
                loadingPreview
              }
              onClick={() => setConfirmOpen(true)}
              icon={<Play size={16} />}
            >
              Chạy Kết chuyển 911 → 4212
            </Button>
          </div>
        </div>
      </div>

      {lastResult && lastResult.vouchers.length > 0 && (
        <Alert variant="success" title="Kết chuyển cuối kỳ thành công">
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span>Đã tạo {lastResult.closedCount} chứng từ kết chuyển:</span>
            {lastResult.vouchers.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onOpenVoucherDetail(v.id)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-control border border-emerald-300 bg-white px-2 py-0.5 font-mono font-bold text-emerald-800 hover:bg-emerald-100 lg:min-h-0"
              >
                <Eye size={12} />
                {v.voucherNo}
              </button>
            ))}
          </div>
        </Alert>
      )}

      {citMetrics && (
        <CitEstimateCard
          metrics={citMetrics}
          periodLabel={`Tháng ${month}/${year} (${closingCode})`}
        />
      )}

      <TabState loading={loadingPreview} empty={false} emptyText="">
        {preview && <ClosingPreviewPanel preview={preview} onOpenVoucherDetail={onOpenVoucherDetail} />}
      </TabState>

      <ConfirmDelete
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        tone="primary"
        warning=""
        confirmLabel="Thực hiện kết chuyển"
        title="Xác nhận Kết chuyển Cuối kỳ (911 → 4212)"
        pending={executing}
        onConfirm={handleExecute}
      >
        {`Hệ thống sẽ tổng hợp doanh thu & chi phí tháng ${month}/${year} trên Sổ Tài chính (chứng từ ${closingCode}) và kết chuyển lãi/lỗ 911 → 4212 vào sổ cái.`}
      </ConfirmDelete>
    </div>
  );
}
