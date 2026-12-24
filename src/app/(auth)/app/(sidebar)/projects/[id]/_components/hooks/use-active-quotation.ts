'use client';

import { useQuery } from '@tanstack/react-query';
import { getActiveProjectQuotation } from '@/actions';
import {
  activeQuotationKey,
  invalidateQuotationQueries,
  quotationMaterialAnalysisKey,
  quotationSaveLockKey,
  quotationSheetKey,
} from '@/utils';
import type { ProjectQuotationDetail } from '@/types';

export {
  activeQuotationKey,
  invalidateQuotationQueries,
  quotationMaterialAnalysisKey,
  quotationSaveLockKey,
  quotationSheetKey,
};

export const technicalSheetsKey = (projectId: number) =>
  ['project_positions', projectId, 'technical_sheets'] as const;

// Báo giá hiện hành của dự án (mỗi dự án một báo giá). Dùng chung cho tab Báo giá và tab Hợp đồng.
export function useActiveQuotation(projectId: number) {
  const { data, isLoading } = useQuery<ProjectQuotationDetail | null>({
    queryKey: activeQuotationKey(projectId),
    queryFn: () => getActiveProjectQuotation(projectId),
    enabled: !!projectId,
  });

  return { quotation: data ?? null, isLoading };
}
