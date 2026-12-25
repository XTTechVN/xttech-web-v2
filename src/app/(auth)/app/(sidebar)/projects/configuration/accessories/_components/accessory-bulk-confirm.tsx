'use client';

import { BulkDeleteConfirm, type CatalogBulkDelete } from '@/components/catalog';
import { ConfirmDelete } from '@/components-remake';
import { DeleteImpactList } from './delete-impact-list';
import { useDeleteImpact } from './use-delete-impact';

interface Props {
  bulk: CatalogBulkDelete;
  brandName?: string;
}

// Xóa hàng loạt là tất cả hoặc không: còn phụ kiện nằm trong combo thì cho bỏ chọn phần vướng
export function AccessoryBulkConfirm({ bulk, brandName }: Props) {
  const { blocked, checking, failed, retry } = useDeleteImpact(bulk.isConfirmOpen ? bulk.selectedIds : []);
  const close = () => bulk.setIsConfirmOpen(false);
  const stuck = blocked.filter((item) => bulk.selectedIdSet.has(item.accessoryId));

  const unselectBlocked = () => {
    stuck.forEach((item) => bulk.toggleSelect(item.accessoryId));
    if (stuck.length === bulk.selectedCount) close();
  };

  if (failed) {
    return (
      <ConfirmDelete isOpen={bulk.isConfirmOpen} title="Không kiểm tra được combo" pending={bulk.pending} confirmLabel="Thử lại" tone="primary" warning="" onClose={close} onConfirm={retry}>
        Không kiểm tra được phụ kiện đã chọn có nằm trong combo hay không.
      </ConfirmDelete>
    );
  }

  if (!checking && stuck.length > 0) {
    return (
      <ConfirmDelete
        isOpen={bulk.isConfirmOpen}
        title="Không thể xóa phụ kiện"
        pending={bulk.pending}
        confirmLabel={`Bỏ chọn ${stuck.length} phụ kiện đang vướng`}
        tone="primary"
        warning=""
        onClose={close}
        onConfirm={unselectBlocked}
      >
        <>
          {stuck.length}/{bulk.selectedCount} phụ kiện đã chọn đang nằm trong combo nên chưa xóa được mục nào.
          <DeleteImpactList items={stuck} />
          <span className="mt-2 block text-xs">Muốn xóa các phụ kiện này, hãy thay thế chúng hoặc gỡ khỏi combo ở tab Combo phụ kiện trước.</span>
        </>
      </ConfirmDelete>
    );
  }

  return <BulkDeleteConfirm bulk={bulk} brandName={brandName} checking={checking} />;
}
