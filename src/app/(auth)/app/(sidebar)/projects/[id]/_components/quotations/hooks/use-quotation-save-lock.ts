'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getProject, getProjectQuotationSaveLock } from '@/actions';
import { useCan } from '@/hooks';
import {
  quotationMaterialAnalysisKey,
  quotationSaveLockKey,
  technicalSheetsKey,
} from '../../hooks/use-active-quotation';

/**
 * Số lần lưu báo giá của dự án: khóa 2 trang chi tiết theo gói và cảnh báo lần lập đầu tiên.
 * Khóa khi save-lock hoặc cờ đi kèm báo giá báo khóa (cái nào mới hơn cũng bắt được); BE vẫn là chốt chặn.
 */
export function useQuotationSaveLock(projectId: number, fallbackLocked = false) {
  const { can } = useCan();
  const queryClient = useQueryClient();

  const { data: saveLock, isLoading } = useQuery({
    queryKey: quotationSaveLockKey(projectId),
    queryFn: () => getProjectQuotationSaveLock(projectId),
    enabled: Boolean(projectId) && can('quotation:read'),
  });
  const { data: project, isLoading: isProjectLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
    enabled: Boolean(projectId) && can('project:read'),
  });

  const isDetailLocked = Boolean(saveLock?.isDetailLocked) || fallbackLocked;

  // Đã khóa thì bỏ luôn dữ liệu chi tiết còn nằm trong cache
  useEffect(() => {
    if (!isDetailLocked) return;
    queryClient.removeQueries({ queryKey: technicalSheetsKey(projectId) });
    queryClient.removeQueries({ queryKey: quotationMaterialAnalysisKey(projectId) });
  }, [isDetailLocked, projectId, queryClient]);

  return {
    saveLock,
    isDetailLocked,
    isLoading,
    project,
    isProjectLoading,
    isFirstSave: (saveLock?.saveCount ?? project?.quotationSaveCount ?? 0) === 0,
  };
}
