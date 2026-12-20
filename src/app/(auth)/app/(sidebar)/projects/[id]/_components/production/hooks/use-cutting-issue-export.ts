'use client';

import { useMutation } from '@tanstack/react-query';
import { getCuttingIssuePreview } from '@/actions';
import { exportReceiptToExcel } from '@/components/warehouse/utils/receipt-export';
import { showErrorToast } from '@/utils';

// Xuất Excel phiếu xuất kho của lệnh; không tạo phiếu, không giữ chỗ vật tư
export function useCuttingIssueExport(projectId: number, orderId: number) {
  const mutation = useMutation({
    mutationFn: async () => {
      const preview = await getCuttingIssuePreview(projectId, orderId);
      await exportReceiptToExcel(preview);
      return preview;
    },
    onError: (err) => showErrorToast(err, 'Lỗi xuất Excel phiếu xuất kho'),
  });

  return {
    exportIssue: () => {
      if (!mutation.isPending) mutation.mutate();
    },
    isExporting: mutation.isPending,
    /** Cảnh báo của bản xem trước vừa xuất */
    zeroCostWarnings: mutation.data?.zeroCostWarnings,
  };
}
