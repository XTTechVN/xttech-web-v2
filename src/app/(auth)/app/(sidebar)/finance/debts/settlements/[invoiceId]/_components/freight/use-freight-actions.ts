'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPurchaseFreight, deletePurchaseFreight, postPurchaseFreight, updatePurchaseFreight } from '@/actions/finance';
import { FREIGHT_ERROR_MAP } from '@/config/finance-settlement';
import { FREIGHT_PREVIEW_KEY, FREIGHT_RECEIPTS_KEY, FREIGHT_WORKSPACE_KEY } from '@/hooks/finance';
import type { PurchaseFreightDetail, PurchaseFreightInput } from '@/types';
import { getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { settlementErrorText, useReloadSettlement } from '../use-settlement-actions';

/** Mã lỗi cho biết dữ liệu trên màn hình đã cũ, phải tải lại */
const RELOAD_CODES = ['SETTLEMENT_CHANGED', 'FREIGHT_EXISTS', 'WRONG_STATE', 'INVOICE_ALREADY_POSTED', 'FREIGHT_HAS_SETTLEMENT'];

export const freightErrorText = (error: unknown, fallback: string) =>
  FREIGHT_ERROR_MAP[getErrorCode(error) ?? ''] ?? settlementErrorText(error, fallback);

export function useReloadFreight() {
  const queryClient = useQueryClient();
  const reloadSettlement = useReloadSettlement();
  return async () => {
    await queryClient.refetchQueries({ queryKey: [FREIGHT_WORKSPACE_KEY] });
    await queryClient.resetQueries({ queryKey: [FREIGHT_PREVIEW_KEY] });
    void queryClient.invalidateQueries({ queryKey: [FREIGHT_RECEIPTS_KEY] });
    await reloadSettlement();
  };
}

interface SaveArgs {
  draft: PurchaseFreightDetail | null;
  input: PurchaseFreightInput;
}

interface PostArgs extends SaveArgs {
  needsSave: boolean;
  previewToken: string;
}

export function useFreightActions() {
  const reload = useReloadFreight();
  const persist = ({ draft, input }: SaveArgs) => (draft ? updatePurchaseFreight(draft.id, input) : createPurchaseFreight(input));

  const fail = (error: unknown, fallback: string, savedDraft = false) => {
    showErrorToast(freightErrorText(error, fallback));
    if (savedDraft || RELOAD_CODES.includes(getErrorCode(error) ?? '')) void reload();
  };

  const save = useMutation({
    mutationFn: persist,
    onSuccess: async () => {
      showSuccessToast('Đã lưu nháp ghi cước');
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
        return await postPurchaseFreight(id, { previewToken });
      } catch (error) {
        fail(error, 'Không thể ghi sổ cước', saved);
        throw error;
      }
    },
    onSuccess: async () => {
      showSuccessToast('Đã ghi sổ cước');
      await reload();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deletePurchaseFreight(id),
    onSuccess: async () => {
      showSuccessToast('Đã xóa nháp ghi cước');
      await reload();
    },
    onError: (e) => fail(e, 'Không thể xóa nháp'),
  });

  return { save, post, remove };
}
