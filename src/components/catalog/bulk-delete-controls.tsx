'use client';

import { ListChecks, Trash2, X } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import type { CatalogBulkDelete } from './use-catalog-bulk-delete';

/** Nút "Xóa hàng loạt" và thanh thao tác khi đang ở chế độ chọn */
export function BulkDeleteButtons({ bulk }: { bulk: CatalogBulkDelete }) {
  if (!bulk.canDelete) return null;
  if (!bulk.isBulkMode) {
    return bulk.hasSelectable ? (
      <Button variant="outline" icon={<ListChecks size={16} />} iconOnly="mobile" onClick={bulk.enterBulkMode}>
        Xóa hàng loạt
      </Button>
    ) : null;
  }
  return (
    <>
      <span className="hidden text-sm tabular-nums text-slate-600 md:inline">
        Đã chọn {bulk.selectedCount}/{bulk.totalCount}
      </span>
      <Button variant="outline" icon={<X size={16} />} iconOnly="mobile" onClick={bulk.exitBulkMode}>
        Hủy chọn
      </Button>
      <Button variant="danger" icon={<Trash2 size={16} />} iconOnly="mobile" disabled={bulk.selectedCount === 0} onClick={() => bulk.setIsConfirmOpen(true)}>
        {`Xóa (${bulk.selectedCount})`}
      </Button>
    </>
  );
}

interface ConfirmProps {
  bulk: CatalogBulkDelete;
  /** Hãng đang xem (nếu có) để nêu trong xác nhận */
  brandName?: string;
  /** Đang kiểm tra trước khi xóa: chưa cho xác nhận */
  checking?: boolean;
}

export function BulkDeleteConfirm({ bulk, brandName, checking }: ConfirmProps) {
  return (
    <ConfirmDelete
      isOpen={bulk.isConfirmOpen}
      title={`Xác nhận xóa hàng loạt ${bulk.noun}`}
      pending={bulk.pending}
      confirmLoading={checking}
      onClose={() => bulk.setIsConfirmOpen(false)}
      onConfirm={bulk.confirm}
    >
      <>
        Xóa <strong className="font-semibold text-slate-900">{bulk.selectedCount}</strong> {bulk.noun}
        {brandName ? (
          <>
            {' '}
            của hãng <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{brandName}</strong>
          </>
        ) : null}
        .{checking && <span className="mt-2 block text-xs italic">Đang kiểm tra combo...</span>}
      </>
    </ConfirmDelete>
  );
}
