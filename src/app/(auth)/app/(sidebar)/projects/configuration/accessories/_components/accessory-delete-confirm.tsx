'use client';

import { usePathname, useRouter } from 'next/navigation';
import { ConfirmDelete } from '@/components-remake';
import type { Accessory } from '@/types';
import { DeleteImpactList } from './delete-impact-list';
import { useDeleteImpact } from './use-delete-impact';

interface Props {
  accessory: Accessory | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  canReplace: boolean;
  onReplace: (accessory: Accessory) => void;
}

// Phụ kiện còn nằm trong combo thì không xóa được: nêu combo và dẫn sang thay thế hoặc sửa combo
export function AccessoryDeleteConfirm({ accessory, pending, onClose, onConfirm, canReplace, onReplace }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { blocked, checking, failed, retry } = useDeleteImpact(accessory ? [accessory.id] : []);
  const isBlocked = !checking && !failed && blocked.length > 0;

  const handleConfirm = () => {
    if (failed) return retry();
    if (!isBlocked) return onConfirm();
    if (canReplace && accessory) return onReplace(accessory);
    onClose();
    router.push(`${pathname}?tab=accessory-combos`);
  };

  const name = (
    <>
      <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{accessory?.name}</strong>
      {accessory?.code ? ` (${accessory.code})` : ''}
    </>
  );

  return (
    <ConfirmDelete
      isOpen={!!accessory}
      title={isBlocked ? 'Không thể xóa phụ kiện' : 'Xác nhận xóa phụ kiện'}
      pending={pending}
      confirmLoading={checking}
      confirmLabel={failed ? 'Thử lại' : isBlocked ? (canReplace ? 'Thay thế phụ kiện' : 'Mở tab Combo') : undefined}
      tone={failed || isBlocked ? 'primary' : 'danger'}
      warning={failed || isBlocked ? '' : undefined}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      {isBlocked ? (
        <>
          Phụ kiện {name} đang nằm trong combo nên không xóa được.
          <DeleteImpactList items={blocked} />
          <span className="mt-2 block text-xs">
            {canReplace
              ? 'Thay thế phụ kiện trong các combo rồi xóa lại. Nếu công cụ thay thế không tìm thấy combo (combo còn trỏ mã cũ), hãy sửa tay ở tab Combo phụ kiện.'
              : 'Gỡ phụ kiện khỏi các combo ở tab Combo phụ kiện rồi xóa lại.'}
          </span>
        </>
      ) : (
        <>
          Xóa phụ kiện {name}.
          {checking && <span className="mt-2 block text-xs italic">Đang kiểm tra combo...</span>}
          {failed && <span className="mt-2 block text-xs text-red-700">Không kiểm tra được phụ kiện có nằm trong combo hay không.</span>}
        </>
      )}
    </ConfirmDelete>
  );
}
