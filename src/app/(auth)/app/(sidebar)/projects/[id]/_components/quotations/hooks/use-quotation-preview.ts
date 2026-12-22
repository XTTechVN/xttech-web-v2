'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { previewProjectQuotation } from '@/actions';
import { showErrorToast } from '@/utils';
import type { ProjectQuotationPreviewRequest, ProjectQuotationPreviewResponse } from '@/types';

const PREVIEW_DEBOUNCE_MS = 500;

/**
 * Tính thử giá real-time (debounce). Giữ kết quả lần tính trước trong lúc tính lại
 * để khung kết quả không nhấp nháy hay co giãn khi người dùng đang gõ hoặc đổi tab hãng.
 */
export function useQuotationPreview(
  projectId: number,
  request: ProjectQuotationPreviewRequest,
  /** false: không gọi preview (thiếu quyền hoặc chưa đủ dữ liệu, vd chưa chọn tầng) */
  isEnabled: boolean,
) {
  const [previewResult, setPreviewResult] = useState<ProjectQuotationPreviewResponse>();
  const { mutate: calculatePreview, isPending: isCalculating } = useMutation({
    mutationFn: (payload: ProjectQuotationPreviewRequest) => previewProjectQuotation(projectId, payload),
    onError: (err) => showErrorToast(err, 'Lỗi tính dự toán'),
  });

  useEffect(() => {
    if (!isEnabled || !projectId) return;
    const timer = setTimeout(
      () => calculatePreview(request, { onSuccess: setPreviewResult }),
      PREVIEW_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [request, isEnabled, projectId, calculatePreview]);

  return { previewResult, isCalculating };
}
