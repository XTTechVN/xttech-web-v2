'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getVoucher } from '@/actions/finance';
import type { RowSelection } from '@/components-remake';
import type { VoucherDetail, VoucherSummary } from '@/types';
import { mapWithConcurrency } from '@/utils/concurrency';
import { getErrorMessage, showErrorToast } from '@/utils/error';
import { printAccountingVouchers, type VoucherPrintOptions } from '@/utils/finance';
import { useBulkDeleteSelection } from '../use-bulk-delete-selection';
import { useVoucherPrintOptions } from './use-voucher-print-options';

const DETAIL_CONCURRENCY = 5;
const VOIDED_REASON = 'Phiếu đã bị hủy';

export const isVoucherPrintable = (voucher: { status: VoucherSummary['status'] }): boolean => voucher.status !== 'voided';

export interface VoucherPrintFailure {
  items: { voucherNo: string; reason: string }[];
  ready: VoucherDetail[];
  options: VoucherPrintOptions;
}

/** Chọn nhiều chứng từ và in một lượt. `rows` theo đúng thứ tự đang hiển thị trên bảng */
export function useVoucherBulkPrint(rows: VoucherSummary[]) {
  const printableRows = useMemo(() => rows.filter(isVoucherPrintable), [rows]);
  const sel = useBulkDeleteSelection(printableRows);
  const loadOptions = useVoucherPrintOptions();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failure, setFailure] = useState<VoucherPrintFailure | null>(null);
  // Mỗi lượt in một số; đổi số = lượt cũ bị hủy
  const runRef = useRef(0);

  useEffect(
    () => () => {
      runRef.current += 1;
    },
    [],
  );

  const cancel = () => {
    runRef.current += 1;
    setProgress(null);
  };

  const enter = () => sel.enterBulkMode();

  const exit = () => {
    cancel();
    setFailure(null);
    sel.exitBulkMode();
  };

  const send = async (vouchers: VoucherDetail[], options: VoucherPrintOptions) => {
    try {
      await printAccountingVouchers(vouchers, options);
    } catch (err) {
      showErrorToast(err, 'Không thể in chứng từ');
    }
  };

  const print = async () => {
    const targets = rows.filter((row) => sel.selectedIdSet.has(row.id));
    if (targets.length === 0) return;

    const run = ++runRef.current;
    const isStale = () => runRef.current !== run;
    setFailure(null);
    setProgress({ done: 0, total: targets.length });

    const results = await mapWithConcurrency(targets, DETAIL_CONCURRENCY, (row) => getVoucher(row.id), {
      shouldStop: isStale,
      onProgress: (done, total) => {
        if (!isStale()) setProgress({ done, total });
      },
    });
    if (isStale()) return;

    const options = await loadOptions();
    if (isStale()) return;
    setProgress(null);
    if (!options) return;

    const ready: VoucherDetail[] = [];
    const failed: VoucherPrintFailure['items'] = [];
    results.forEach((result, index) => {
      const { voucherNo } = targets[index];
      if (result.status === 'rejected') {
        failed.push({ voucherNo, reason: getErrorMessage(result.reason) });
      } else if (!isVoucherPrintable(result.value)) {
        failed.push({ voucherNo, reason: VOIDED_REASON });
      } else {
        ready.push(result.value);
      }
    });

    if (failed.length === 0) {
      await send(ready, options);
    } else if (ready.length === 0) {
      showErrorToast(null, `Không in được phiếu nào: ${failed[0].reason}`);
    } else {
      setFailure({ items: failed, ready, options });
    }
  };

  const printReady = async () => {
    if (!failure) return;
    setFailure(null);
    await send(failure.ready, failure.options);
  };

  const rowSelection: RowSelection<VoucherSummary> | undefined = sel.isBulkMode
    ? {
        isSelected: (r) => sel.selectedIdSet.has(r.id),
        isSelectable: isVoucherPrintable,
        onToggle: (r) => sel.toggleSelect(r.id),
        allSelected: sel.isAllSelected,
        partial: sel.isPartiallySelected,
        onToggleAll: sel.toggleSelectAll,
      }
    : undefined;

  return {
    isPrintMode: sel.isBulkMode,
    enter,
    exit,
    cancel,
    selectedCount: sel.selectedCount,
    totalCount: sel.totalCount,
    allSelected: sel.isAllSelected,
    toggleSelectAll: sel.toggleSelectAll,
    hasPrintable: printableRows.length > 0,
    rowSelection,
    progress,
    print,
    failure,
    printReady,
    dismissFailure: () => setFailure(null),
  };
}

export type VoucherBulkPrint = ReturnType<typeof useVoucherBulkPrint>;
