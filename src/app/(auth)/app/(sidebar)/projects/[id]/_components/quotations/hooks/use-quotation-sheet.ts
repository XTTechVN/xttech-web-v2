'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { exportProjectQuotationExcel, getProjectQuotationSheet } from '@/actions';
import { usePositionPreviewSync } from '@/hooks';
import { showErrorToast } from '@/utils';
import type { QuotationAccessoryMode, QuotationSheet } from '@/types';
import { quotationSheetKey } from '../../hooks/use-active-quotation';

// Chờ tối đa bấy nhiêu giây để tạo bù ảnh cửa trước khi xuất Excel
const PREVIEW_WAIT_MS = 60_000;

/**
 * Bảng báo giá theo tầng của báo giá hiện hành.
 * Chế độ gộp/tách phụ kiện chỉ đổi cách hiển thị, không ghi lại giá đã lưu.
 */
export function useQuotationSheet(
  projectId: number,
  quotationId: number,
  initialMode: QuotationAccessoryMode,
) {
  const [accessoryMode, setAccessoryMode] = useState<QuotationAccessoryMode>(initialMode);

  const { sync: syncPreviews, canSync } = usePositionPreviewSync(projectId);
  const [isPreparingImages, setIsPreparingImages] = useState(false);

  const { data: sheet, isLoading, refetch: refetchSheet } = useQuery<QuotationSheet>({
    queryKey: [...quotationSheetKey(projectId), quotationId, accessoryMode],
    queryFn: () => getProjectQuotationSheet(projectId, quotationId, accessoryMode),
    placeholderData: keepPreviousData,
  });

  const { mutate: exportExcel, isPending: isExporting } = useMutation({
    mutationFn: async (filename: string) => {
      if (canSync) {
        // Tạo bù ảnh cửa còn thiếu rồi xuất phần đã có (quá hạn thì xuất luôn)
        setIsPreparingImages(true);
        try {
          await Promise.race([
            syncPreviews(),
            new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_WAIT_MS)),
          ]);
        } finally {
          setIsPreparingImages(false);
        }
      }
      await exportProjectQuotationExcel(projectId, quotationId, filename, accessoryMode);
      const { data: fresh } = await refetchSheet();
      const missing = fresh?.missingPreviewCount ?? 0;
      if (missing > 0) {
        toast(
          canSync
            ? `${missing} cửa chưa có ảnh trong file Excel, sẽ tự tạo khi bạn mở lại báo giá`
            : `${missing} cửa chưa có ảnh trong file Excel, hãy nhờ người có quyền sửa cửa mở báo giá để tạo ảnh`,
        );
      }
    },
    onError: (err) => showErrorToast(err, 'Lỗi xuất Excel báo giá'),
  });

  return {
    sheet,
    isLoading,
    accessoryMode,
    setAccessoryMode,
    exportExcel,
    isExporting,
    isPreparingImages,
    syncPreviews,
  };
}
