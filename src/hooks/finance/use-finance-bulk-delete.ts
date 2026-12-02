'use client';

import { useCallback, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { RowSelection } from '@/components-remake';
import type { BulkDeleteFinanceResponse } from '@/types';
import { showErrorToast } from '@/utils/error';
import { useBulkDeleteSelection } from '../use-bulk-delete-selection';

/** Phiếu chọn được để xóa khi BE cho phép (`_can.delete`): phiếu đã ghi sổ không chọn được */
export const isVoucherSelectable = (voucher: { _can: { delete: boolean } | null }): boolean => Boolean(voucher._can?.delete);

interface Options<T> {
  rows: T[];
  /** `can('finance_voucher:delete')` ở cấp trang; không có quyền thì không có chế độ chọn */
  canDelete: boolean;
  /** Dòng nào được chọn (phiếu: `_can.delete` do BE quyết); mặc định mọi dòng */
  isSelectable?: (row: T) => boolean;
  remove: (ids: number[]) => Promise<BulkDeleteFinanceResponse>;
  /** Làm mới danh sách sau khi xóa */
  onDeleted: () => void;
  /** Tên đối tượng cho thông báo, vd "phiếu" */
  noun: string;
}

/**
 * Chọn nhiều và xóa hàng loạt chứng từ tài chính. Trả đúng hình dạng `CatalogBulkDelete`
 * (dùng lại `BulkDeleteButtons` / `BulkDeleteConfirm`), thêm `result` để mở bảng kết quả khi có dòng bị bỏ qua.
 */
export function useFinanceBulkDelete<T extends { id: number }>({
  rows,
  canDelete,
  isSelectable,
  remove,
  onDeleted,
  noun,
}: Options<T>) {
  const selectableRows = useMemo(
    () => (isSelectable ? rows.filter(isSelectable) : rows),
    [rows, isSelectable],
  );
  const sel = useBulkDeleteSelection(selectableRows);
  const [result, setResult] = useState<BulkDeleteFinanceResponse | null>(null);

  const mutation = useMutation({
    mutationFn: (ids: number[]) => remove(ids),
    onSuccess: (res) => {
      onDeleted();
      sel.exitBulkMode();
      if (res.skippedCount > 0) {
        setResult(res);
      } else {
        toast.success(`Đã xóa ${res.deletedCount} ${noun}`);
      }
    },
    onError: (e) => showErrorToast(e, `Không thể xóa hàng loạt ${noun}`),
  });

  const clearResult = useCallback(() => setResult(null), []);

  const rowSelection: RowSelection<T> | undefined = sel.isBulkMode
    ? {
        isSelected: (r) => sel.selectedIdSet.has(r.id),
        isSelectable,
        onToggle: (r) => sel.toggleSelect(r.id),
        allSelected: sel.isAllSelected,
        partial: sel.isPartiallySelected,
        onToggleAll: sel.toggleSelectAll,
      }
    : undefined;

  return {
    ...sel,
    canDelete,
    noun,
    hasSelectable: selectableRows.length > 0,
    rowSelection,
    pending: mutation.isPending,
    confirm: () => mutation.mutate(sel.selectedIds),
    result,
    clearResult,
  };
}
