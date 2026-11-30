'use client';

import { useQuery } from '@tanstack/react-query';
import { getActiveProjectQuotation } from '@/actions';
import {
  activeQuotationKey,
  invalidateQuotationQueries,
  quotationMaterialAnalysisKey,
  quotationSheetKey,
} from '@/utils';
import type { ProjectQuotationDetail } from '@/types';

export { activeQuotationKey, invalidateQuotationQueries, quotationMaterialAnalysisKey, quotationSheetKey };

export const technicalSheetsKey = (projectId: number, designOptionId?: number | null) =>
  ['project_positions', projectId, 'technical_sheets', designOptionId ?? 'official'] as const;

// Báo giá hiện hành của dự án (cửa chính thức), hoặc của một phương án thiết kế đang chào khách.
// Dùng chung cho tab Báo giá và tab Hợp đồng.
export function useActiveQuotation(projectId: number, designOptionId?: number | null) {
  const { data, isLoading } = useQuery<ProjectQuotationDetail | null>({
    queryKey: [...activeQuotationKey(projectId), designOptionId ?? 'official'],
    queryFn: () => getActiveProjectQuotation(projectId, designOptionId),
    enabled: !!projectId,
  });

  return { quotation: data ?? null, isLoading };
}
