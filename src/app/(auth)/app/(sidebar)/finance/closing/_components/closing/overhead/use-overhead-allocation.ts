'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { executeOverheadAllocation, previewOverheadAllocation } from '@/actions';
import type {
  OverheadAllocationMode,
  OverheadAllocationPreview,
  OverheadAllocationRun,
} from '@/types';
import { showSuccessToast } from '@/utils';
import { showOverheadAllocationError } from '@/utils/finance';
import {
  toPayload,
  type OverheadAdjustmentDraft,
} from './overhead-adjustments';

/** Trạng thái và thao tác của màn phân bổ chi phí SXC: kỳ, bản xem trước, điều chỉnh tay đang áp dụng, chạy phân bổ */
export function useOverheadAllocation(onAllocated?: () => void) {
  const queryClient = useQueryClient();
  const now = dayjs();
  const [year, setYear] = useState<number>(now.year());
  const [month, setMonth] = useState<number>(now.month() + 1);
  const [preview, setPreview] = useState<OverheadAllocationPreview | null>(null);
  const [lastRun, setLastRun] = useState<OverheadAllocationRun | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [executing, setExecuting] = useState(false);
  // Điều chỉnh tay đang áp dụng cho bản xem trước; `adjVersion` đổi thì trình soạn dựng lại từ `applied`
  const [applied, setApplied] = useState<OverheadAdjustmentDraft[]>([]);
  const [adjVersion, setAdjVersion] = useState(0);
  const [draftDirty, setDraftDirty] = useState(false);

  // Đổi kỳ: bỏ bản xem trước và điều chỉnh của kỳ cũ để không chạy nhầm số của kỳ khác
  const changePeriod = (nextYear: number, nextMonth: number) => {
    setYear(nextYear);
    setMonth(nextMonth);
    setPreview(null);
    setLastRun(null);
    setApplied([]);
    setAdjVersion((v) => v + 1);
    setDraftDirty(false);
  };

  // Chế độ của bản xem trước đang hiển thị: áp lại điều chỉnh và chạy phân bổ phải giữ đúng chế độ này
  const mode: OverheadAllocationMode = preview?.mode ?? 'initial';

  const handlePreview = async (
    nextApplied: OverheadAdjustmentDraft[] = applied,
    nextMode: OverheadAllocationMode = mode,
  ) => {
    setLoadingPreview(true);
    setLastRun(null);
    try {
      const res = await previewOverheadAllocation({
        year,
        month,
        mode: nextMode,
        projectAdjustments: toPayload(nextApplied),
      });
      setPreview(res);
      setApplied(nextApplied);
      setAdjVersion((v) => v + 1);
      setDraftDirty(false);
    } catch (err) {
      showOverheadAllocationError(err, 'Không thể tính toán xem trước phân bổ chi phí chung');
    } finally {
      setLoadingPreview(false);
    }
  };

  /** Trả về `true` khi đã chạy xong để cha đóng hộp xác nhận */
  const handleExecute = async (postingDate: string, description: string): Promise<boolean> => {
    setExecuting(true);
    try {
      const run = await executeOverheadAllocation({
        year,
        month,
        mode,
        postingDate: postingDate || undefined,
        description: description.trim() || undefined,
        projectAdjustments: toPayload(applied),
      });
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(
        `Đã phân bổ chi phí chung kỳ ${month}/${year}, lần ${run.runNo} (${run.voucherNo || `#${run.id}`})`,
      );
      await handlePreview([], 'initial');
      // Đặt sau khi xem trước lại vì `handlePreview` xóa `lastRun`
      setLastRun(run);
      onAllocated?.();
      return true;
    } catch (err) {
      showOverheadAllocationError(err, 'Không thể thực thi phân bổ chi phí chung');
      return false;
    } finally {
      setExecuting(false);
    }
  };

  return {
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
  };
}
