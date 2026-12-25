'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createPurchaseAdjustment,
  deletePurchaseAdjustment,
  postPurchaseAdjustment,
  updatePurchaseAdjustment,
} from '@/actions/finance';
import { ADJUSTMENT_PREVIEW_KEY, ADJUSTMENT_WORKSPACE_KEY } from '@/hooks/finance';
import type { PurchaseAdjustmentDetail, PurchaseAdjustmentInput } from '@/types';
import { getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { settlementErrorText, useReloadSettlement } from '../use-settlement-actions';

/** Mã lỗi cho biết dữ liệu trên màn hình đã cũ, phải tải lại */
const RELOAD_CODES = ['SETTLEMENT_CHANGED', 'ADJUSTMENT_DRAFT_EXISTS', 'WRONG_STATE', 'INVOICE_ALREADY_POSTED'];

export function useReloadAdjustment() {
  const queryClient = useQueryClient();
  const reloadSettlement = useReloadSettlement();
  return async () => {
    await queryClient.refetchQueries({ queryKey: [ADJUSTMENT_WORKSPACE_KEY] });
    await queryClient.resetQueries({ queryKey: [ADJUSTMENT_PREVIEW_KEY] });
    await reloadSettlement();
  };
}

interface SaveArgs {
  draft: PurchaseAdjustmentDetail | null;
  input: PurchaseAdjustmentInput;
}

interface PostArgs extends SaveArgs {
  needsSave: boolean;
  previewToken: string;
}

export function useAdjustmentActions() {
  const reload = useReloadAdjustment();
  const persist = ({ draft, input }: SaveArgs) => (draft ? updatePurchaseAdjustment(draft.id, input) : createPurchaseAdjustment(input));

  const fail = (error: unknown, fallback: string, savedDraft = false) => {
    showErrorToast(settlementErrorText(error, fallback));
    if (savedDraft || RELOAD_CODES.includes(getErrorCode(error) ?? '')) void reload();
  };

  const save = useMutation({
    mutationFn: persist,
    onSuccess: async () => {
      showSuccessToast('Đã lưu nháp điều chỉnh');
      await reload();
    },
    onError: (e) => fail(e, 'Không thể lưu nháp'),
  });

  const post = useMutation({
    mutationFn: async ({ needsSave, previewToken, ...args }: PostArgs) => {
      let id = args.draft?.id;
      let saved = false;
      try {
        if (needsSave || id === undefined) {
          id = (await persist(args)).id;
          saved = true;
        }
        return await postPurchaseAdjustment(id, { previewToken });
      } catch (error) {
        fail(error, 'Không thể ghi sổ điều chỉnh', saved);
        throw error;
      }
    },
    onSuccess: async () => {
      showSuccessToast('Đã ghi sổ điều chỉnh');
      await reload();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deletePurchaseAdjustment(id),
    onSuccess: async () => {
      showSuccessToast('Đã xóa nháp điều chỉnh');
      await reload();
    },
    onError: (e) => fail(e, 'Không thể xóa nháp'),
  });

  return { save, post, remove };
}
