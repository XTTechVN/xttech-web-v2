'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createPurchaseSettlement,
  deletePurchaseSettlement,
  postPurchaseSettlement,
  updatePurchaseSettlement,
} from '@/actions/finance';
import { useFinanceShell } from '@/components/finance/shell';
import { SETTLEMENT_ISSUE_MAP } from '@/config/finance-settlement';
import { SETTLEMENT_PREVIEW_KEY, SETTLEMENT_WORKSPACE_KEY } from '@/hooks/finance';
import type { PurchaseSettlementDetail, SettlementInput } from '@/types';
import { getErrorCode, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';

/** Mã lỗi cho biết dữ liệu trên màn hình đã cũ, phải tải lại */
const RELOAD_CODES = ['SETTLEMENT_CHANGED', 'SETTLEMENT_DRAFT_EXISTS', 'WRONG_STATE', 'INVOICE_ALREADY_POSTED', 'SOURCE_ALREADY_IMPORTED'];

/** Câu tiếng Việt của lỗi đối chiếu; ưu tiên lời máy chủ */
export const settlementErrorText = (error: unknown, fallback: string) =>
  getErrorMessage(error, SETTLEMENT_ISSUE_MAP[getErrorCode(error) ?? ''] ?? fallback);

export function useReloadSettlement() {
  const queryClient = useQueryClient();
  const { refreshAll } = useFinanceShell();
  return async () => {
    await queryClient.refetchQueries({ queryKey: [SETTLEMENT_WORKSPACE_KEY] });
    await queryClient.resetQueries({ queryKey: [SETTLEMENT_PREVIEW_KEY] });
    void queryClient.invalidateQueries({ queryKey: ['purchase-settlements'] });
    await refreshAll();
  };
}

interface SaveArgs {
  draft: PurchaseSettlementDetail | null;
  input: SettlementInput;
}

interface PostArgs extends SaveArgs {
  /** Có thay đổi chưa lưu (hoặc chưa có nháp) thì lưu trước khi ghi */
  needsSave: boolean;
  previewToken: string;
}

export function useSettlementActions() {
  const reload = useReloadSettlement();
  const persist = ({ draft, input }: SaveArgs) => (draft ? updatePurchaseSettlement(draft.id, input) : createPurchaseSettlement(input));

  const fail = (error: unknown, fallback: string, savedDraft = false) => {
    const code = getErrorCode(error);
    if (code === 'SETTLEMENT_CHANGED') showErrorToast(SETTLEMENT_ISSUE_MAP.SETTLEMENT_CHANGED);
    else showErrorToast(settlementErrorText(error, fallback));
    if (savedDraft || RELOAD_CODES.includes(code ?? '')) void reload();
  };

  const save = useMutation({
    mutationFn: persist,
    onSuccess: async () => {
      showSuccessToast('Đã lưu nháp đối chiếu');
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
        return await postPurchaseSettlement(id, { previewToken });
      } catch (error) {
        fail(error, 'Không thể ghi sổ đối chiếu', saved);
        throw error;
      }
    },
    onSuccess: async () => {
      showSuccessToast('Đã ghi sổ đối chiếu');
      await reload();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deletePurchaseSettlement(id),
    onSuccess: async () => {
      showSuccessToast('Đã xóa nháp đối chiếu');
      await reload();
    },
    onError: (e) => fail(e, 'Không thể xóa nháp'),
  });

  return { save, post, remove };
}
