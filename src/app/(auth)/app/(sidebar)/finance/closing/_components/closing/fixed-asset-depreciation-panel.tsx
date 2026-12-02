'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Calculator, Eye, Landmark, Play } from 'lucide-react';
import { Alert, Input } from '@/components';
import { Button, ConfirmDelete, DateTimeField, Select, TabState } from '@/components-remake';
import { executeFixedAssetDepreciation, previewFixedAssetDepreciation } from '@/actions';
import { useCan } from '@/hooks';
import type { FixedAssetDepreciationPreview, FixedAssetDepreciationRun } from '@/types';
import { formatCurrency, showErrorToast, showSuccessToast } from '@/utils';
import { lastDayOfMonth } from '@/utils/finance';
import { MONTH_LABELS } from './closing.constants';
import { FixedAssetDepreciationPreviewPanel } from './fixed-asset-depreciation-preview';
import { FixedAssetDepreciationRuns } from './fixed-asset-depreciation-runs';

export interface FixedAssetDepreciationPanelProps {
  onOpenVoucherDetail: (voucherId: number) => void;
  onDepreciated?: () => void;
}

/** Panel "Khấu hao TSCĐ": xem trước, thực thi qua xác nhận, lịch sử và hủy kỳ */
export function FixedAssetDepreciationPanel({
  onOpenVoucherDetail,
  onDepreciated,
}: FixedAssetDepreciationPanelProps) {
  const canPost = useCan().can('finance_voucher:post');
  const queryClient = useQueryClient();
  const now = dayjs();
  const [year, setYear] = useState<number>(now.year());
  const [month, setMonth] = useState<number>(now.month() + 1);
  const [postingDate, setPostingDate] = useState('');
  const [description, setDescription] = useState('');
  const [preview, setPreview] = useState<FixedAssetDepreciationPreview | null>(null);
  const [lastRun, setLastRun] = useState<FixedAssetDepreciationRun | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const yearOptions = [now.year() - 1, now.year(), now.year() + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));
  const monthOptions = MONTH_LABELS.map((m) => ({ value: String(m.month), label: m.name }));
  const monthStart = dayjs(new Date(year, month - 1, 1)).format('YYYY-MM-DD');
  const monthEnd = lastDayOfMonth(year, month);

  const runPreview = async (y: number, m: number) => {
    setLoadingPreview(true);
    try {
      setPreview(await previewFixedAssetDepreciation({ year: y, month: m }));
    } catch (err) {
      showErrorToast(err, 'Không thể tính toán xem trước khấu hao tài sản cố định');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handlePreview = () => {
    setLastRun(null);
    return runPreview(year, month);
  };

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const run = await executeFixedAssetDepreciation({
        year,
        month,
        postingDate: postingDate || undefined,
        description: description.trim() || undefined,
      });
      setLastRun(run);
      setConfirmOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã chạy khấu hao TSCĐ kỳ ${month}/${year} (${run.voucherNo || `#${run.id}`})`);
      await runPreview(year, month);
      onDepreciated?.();
    } catch (err) {
      showErrorToast(err, 'Không thể chạy khấu hao tài sản cố định');
    } finally {
      setExecuting(false);
    }
  };

  // Kết quả xem trước chỉ dùng được cho đúng kỳ đã chọn lúc bấm Xem trước
  const isFresh = preview !== null && preview.year === year && preview.month === month;
  const canExecute = isFresh && preview.canExecute && !loadingPreview;

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4">
        <div className="flex items-start gap-2 rounded-control border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs text-slate-700">
          <Landmark size={16} className="mt-0.5 shrink-0 text-primary" />
          <span>
            Tự tính khấu hao tài sản cố định đang sử dụng và ghi 1 chứng từ tổng hợp (KH): <strong>Nợ chi phí (627 / 6414 / 6424 hoặc 154 / 6421 / 6422)</strong> / <strong>Có 2141 / 2142 / 2143</strong>, kèm dòng theo từng tài sản. Chạy khấu hao <strong>trước</strong> khi phân bổ chi phí chung.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Select
            label="Năm tài chính"
            value={String(year)}
            onChange={(v) => {
              setYear(Number(v));
              setPostingDate('');
            }}
            options={yearOptions}
          />
          <Select
            label="Tháng khấu hao"
            value={String(month)}
            onChange={(v) => {
              setMonth(Number(v));
              setPostingDate('');
            }}
            options={monthOptions}
          />
          <DateTimeField
            label="Ngày ghi sổ (Mặc định cuối tháng)"
            value={postingDate}
            min={monthStart}
            max={monthEnd}
            onChange={setPostingDate}
          />
          <Input
            label="Diễn giải chứng từ khấu hao"
            placeholder={`Khấu hao TSCĐ T${month}/${year}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2">
          <Button
            variant="outline"
            loading={loadingPreview}
            onClick={handlePreview}
            icon={<Calculator size={16} />}
          >
            Xem trước Khấu hao
          </Button>
          <Button
            disabled={!canExecute || !canPost}
            onClick={() => setConfirmOpen(true)}
            icon={<Play size={16} />}
          >
            Chạy Khấu hao Kỳ
          </Button>
        </div>
        {!canPost && (
          <p className="text-xs text-slate-500">Bạn chưa có quyền ghi sổ chứng từ nên chỉ xem trước được khấu hao.</p>
        )}
      </div>

      {lastRun?.voucherId && (
        <Alert variant="success" title="Đã tạo chứng từ Khấu hao TSCĐ">
          <div className="flex flex-wrap items-center gap-2">
            <span>Chứng từ khấu hao:</span>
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

      <TabState loading={loadingPreview} empty={false} emptyText="">
        {preview && <FixedAssetDepreciationPreviewPanel preview={preview} />}
      </TabState>

      <FixedAssetDepreciationRuns onOpenVoucherDetail={onOpenVoucherDetail} onChanged={onDepreciated} />

      <ConfirmDelete
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        tone="primary"
        warning=""
        confirmLabel="Chạy khấu hao"
        title={`Xác nhận Khấu hao TSCĐ Tháng ${month}/${year}`}
        pending={executing}
        onConfirm={handleExecute}
      >
        {`Hệ thống sẽ ghi 1 chứng từ tổng hợp (KH) khấu hao ${formatCurrency(preview?.totalAmount ?? 0)} cho ${preview?.assetCount ?? 0} tài sản, trong đó không được trừ thuế ${formatCurrency(preview?.totalNonDeductible ?? 0)}.`}
      </ConfirmDelete>
    </div>
  );
}
