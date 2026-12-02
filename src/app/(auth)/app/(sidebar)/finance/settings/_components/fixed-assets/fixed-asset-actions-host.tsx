'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ConfirmDelete } from '@/components-remake';
import { deleteFixedAsset, reverseFixedAssetDisposal } from '@/actions/finance';
import type { FixedAsset } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { getFixedAssetErrorMessage } from '@/utils/finance';
import { FixedAssetAdjustDrawer } from './fixed-asset-adjust-drawer';
import { FixedAssetDisposeDrawer } from './fixed-asset-dispose-drawer';
import { FixedAssetFormDrawer } from './fixed-asset-form-drawer';

export type FixedAssetAction =
  | { type: 'form'; asset: FixedAsset | null }
  | { type: 'adjust'; asset: FixedAsset }
  | { type: 'dispose'; asset: FixedAsset }
  | { type: 'delete'; asset: FixedAsset }
  | { type: 'reverse'; asset: FixedAsset };

interface Props {
  action: FixedAssetAction | null;
  onClose: () => void;
  /** Từ form đang sửa chuyển sang Điều chỉnh */
  onSwitch: (action: FixedAssetAction) => void;
}

/** Các drawer và hộp xác nhận thao tác trên tài sản; chỉ một thao tác mở tại một thời điểm */
export function FixedAssetActionsHost({ action, onClose, onSwitch }: Props) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  // Giữ tài sản của lần mở gần nhất để hộp xác nhận không nháy chữ khi đang đóng
  const [lastAsset, setLastAsset] = useState<FixedAsset | null>(null);
  if (action?.asset && action.asset !== lastAsset) setLastAsset(action.asset);

  const run = async (task: () => Promise<unknown>, success: string, failure: string) => {
    setPending(true);
    try {
      await task();
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(success);
      onClose();
    } catch (err) {
      showErrorToast(getFixedAssetErrorMessage(err, failure));
    } finally {
      setPending(false);
    }
  };

  const formAsset = action?.type === 'form' ? action.asset : null;
  const target = action && action.type !== 'form' ? action.asset : lastAsset;

  return (
    <>
      <FixedAssetFormDrawer
        isOpen={action?.type === 'form'}
        onClose={onClose}
        asset={formAsset}
        onRequestAdjust={(asset) => onSwitch({ type: 'adjust', asset })}
      />
      <FixedAssetAdjustDrawer
        isOpen={action?.type === 'adjust'}
        onClose={onClose}
        asset={action?.type === 'adjust' ? action.asset : null}
      />
      <FixedAssetDisposeDrawer
        isOpen={action?.type === 'dispose'}
        onClose={onClose}
        asset={action?.type === 'dispose' ? action.asset : null}
      />

      <ConfirmDelete
        isOpen={action?.type === 'delete'}
        onClose={onClose}
        title="Xóa tài sản cố định"
        pending={pending}
        onConfirm={() =>
          target &&
          run(() => deleteFixedAsset(target.id), `Đã xóa tài sản ${target.name}`, 'Không thể xóa tài sản cố định')
        }
      >
        Xác nhận xóa tài sản <strong>{target?.name}</strong> ({target?.code})? Chỉ xóa được tài sản chưa có khấu hao.
      </ConfirmDelete>

      <ConfirmDelete
        isOpen={action?.type === 'reverse'}
        onClose={onClose}
        tone="primary"
        title="Hủy thanh lý tài sản"
        confirmLabel="Hủy thanh lý"
        warning=""
        pending={pending}
        onConfirm={() =>
          target &&
          run(
            () => reverseFixedAssetDisposal(target.id),
            `Đã hủy thanh lý tài sản ${target.code}`,
            'Không thể hủy thanh lý tài sản',
          )
        }
      >
        Hủy thanh lý tài sản <strong>{target?.name}</strong> ({target?.code}): chứng từ thanh lý sẽ bị hủy và tài sản trở lại trạng thái đang sử dụng.
      </ConfirmDelete>
    </>
  );
}
