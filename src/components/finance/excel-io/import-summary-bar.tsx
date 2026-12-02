'use client';

import { Loader2 } from 'lucide-react';
import { Tabs } from '@/components-remake';
import { FINANCE_IMPORT_ROW_STATE_MAP } from '@/config/finance-excel-io';
import type { ImportFilter } from '@/hooks/finance/use-import-session';

interface Props {
  counts: Record<ImportFilter, number>;
  filter: ImportFilter;
  onFilterChange: (filter: ImportFilter) => void;
  validating: boolean;
  /** "hóa đơn" hoặc "phiếu" */
  noun: string;
}

/** Hàng tab lọc theo trạng thái (kèm số lượng) và dòng tóm tắt, hiện cờ khi đang kiểm tra lại với server */
export function ImportSummaryBar({ counts, filter, onFilterChange, validating, noun }: Props) {
  const tabs: Array<{ value: ImportFilter; label: string }> = [
    { value: 'all', label: `Tất cả (${counts.all})` },
    ...(counts.new > 0 ? [{ value: 'new' as const, label: `${FINANCE_IMPORT_ROW_STATE_MAP.new.label} (${counts.new})` }] : []),
    { value: 'ok', label: `${FINANCE_IMPORT_ROW_STATE_MAP.ok.label} (${counts.ok})` },
    { value: 'warning', label: `${FINANCE_IMPORT_ROW_STATE_MAP.warning.label} (${counts.warning})` },
    { value: 'error', label: `${FINANCE_IMPORT_ROW_STATE_MAP.error.label} (${counts.error})` },
    { value: 'duplicate', label: `${FINANCE_IMPORT_ROW_STATE_MAP.duplicate.label} (${counts.duplicate})` },
  ];
  return (
    <div className="space-y-1">
      <Tabs tabs={tabs} value={filter} onChange={onFilterChange} label={`Lọc ${noun} theo trạng thái`} autoScroll={false} />
      <p className="flex items-center gap-1.5 text-xs text-slate-500" aria-live="polite">
        {validating ? (
          <>
            <Loader2 size={12} className="animate-spin" aria-hidden />
            Đang kiểm tra lại với hệ thống...
          </>
        ) : (
          `Tổng ${counts.all} ${noun}. Sửa trực tiếp trong bảng, hệ thống tự kiểm tra lại sau mỗi lần sửa.`
        )}
      </p>
    </div>
  );
}
