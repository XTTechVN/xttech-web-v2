'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createStockCount } from '@/actions';
import { useCan } from '@/hooks';
import type { StockCountResponse } from '@/types';
import { getErrorMessage, showErrorToast } from '@/utils';
import { refreshWarehouse } from '../utils/format';
import { getAccountingNotice } from './stock-count-utils';

const MAX_WARNING_TOASTS = 3;

// Gửi phiếu cân kho: thông báo kết quả, cảnh báo, và tải lại tồn kho (kể cả khi lỗi, để lộ dòng có tồn đã đổi)
export function useStockCount(onSaved: (result: StockCountResponse) => void) {
  const { can } = useCan();
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: createStockCount,
    onSuccess: (result) => {
      refreshWarehouse();
      toast.success(result.applied ? `Đã cân kho ${result.changedCount} mặt hàng` : 'Đã gửi, chờ duyệt');
      const notice = getAccountingNotice(result);
      if (notice) toast(notice, { duration: 8000 });
      result.warnings.slice(0, MAX_WARNING_TOASTS).forEach((w) => toast(w.message, { duration: 8000 }));
      const rest = result.warnings.length - MAX_WARNING_TOASTS;
      if (rest > 0) toast(`Còn ${rest} cảnh báo khác`, { duration: 8000 });
      onSaved(result);
    },
    onError: (e) => {
      refreshWarehouse();
      showErrorToast(e, 'Không thể cân kho');
    },
  });

  return {
    submit: mutate,
    pending: isPending,
    errorMessage: error ? getErrorMessage(error, 'Không thể cân kho') : null,
    resetError: reset,
    submitLabel: can('warehouse_receipt:approve') ? 'Lưu' : 'Gửi duyệt',
  };
}
