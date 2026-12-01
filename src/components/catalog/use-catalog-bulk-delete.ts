'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { RowSelection } from '@/components-remake';
import { useBulkDeleteSelection } from '@/hooks';
import type { BulkDeleteResponse } from '@/types';
import { showErrorToast } from '@/utils';

interface Options<T> {
  rows: T[];
  /** `can('catalog:delete')`: không có quyền thì không có chế độ chọn */
  canDelete: boolean;
  /** Gọi API xóa hàng loạt (`bulkDelete*` trong actions) */
  remove: (ids: number[]) => Promise<BulkDeleteResponse>;
  /** Làm mới các danh sách liên quan sau khi xóa */
  onDeleted: () => void;
  /** Tên đối tượng cho thông báo, vd "phụ kiện" */
  noun: string;
}

/**
 * Chọn nhiều và xóa hàng loạt cho các bảng danh mục (bao gồm bản ghi `isSystem` sẽ tự ẩn theo doanh nghiệp).
 */
export function useCatalogBulkDelete<T extends { id: number; isSystem?: boolean | null }>({ rows, canDelete, remove, onDeleted, noun }: Options<T>) {
  const sel = useBulkDeleteSelection(rows);

  const mutation = useMutation({
    mutationFn: (ids: number[]) => remove(ids),
    onSuccess: (res) => {
      onDeleted();
      toast.success(`Đã xóa ${res.deletedCount} ${noun}`);
      sel.exitBulkMode();
    },
    onError: (e) => showErrorToast(e, `Không thể xóa hàng loạt ${noun}`),
  });

  const rowSelection: RowSelection<T> | undefined = sel.isBulkMode
    ? {
        isSelected: (r) => sel.selectedIdSet.has(r.id),
        onToggle: (r) => sel.toggleSelect(r.id),
        allSelected: sel.isAllSelected,
        partial: sel.isPartiallySelected,
        onToggleAll: sel.toggleSelectAll,
      }
    : undefined;

  return { ...sel, canDelete, noun, hasSelectable: rows.length > 0, rowSelection, pending: mutation.isPending, confirm: () => mutation.mutate(sel.selectedIds) };
}

// Phần không phụ thuộc kiểu dòng, truyền cho nút và hộp xác nhận
export type CatalogBulkDelete = Omit<ReturnType<typeof useCatalogBulkDelete>, 'rowSelection'>;
