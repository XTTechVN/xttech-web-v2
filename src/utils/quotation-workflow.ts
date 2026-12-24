import queryClient from './query';
import type { QuotationOverviewItem } from '@/types';

export const activeQuotationKey = (projectId: number) => ['project_quotation_active', projectId];

export const quotationSheetKey = (projectId: number) => ['project_quotation_sheet', projectId];

export const quotationMaterialAnalysisKey = (projectId: number) =>
  ['project_quotation_material_analysis', projectId] as const;

export const quotationSaveLockKey = (projectId: number) =>
  ['project_quotation_save_lock', projectId] as const;

// Làm mới mọi dữ liệu phụ thuộc báo giá hiện hành (báo giá, bảng báo giá, dự án)
export const invalidateQuotationQueries = (projectId: number) => {
  queryClient.invalidateQueries({ queryKey: activeQuotationKey(projectId) });
  queryClient.invalidateQueries({ queryKey: quotationSheetKey(projectId) });
  queryClient.invalidateQueries({ queryKey: quotationMaterialAnalysisKey(projectId) });
  queryClient.invalidateQueries({ queryKey: quotationSaveLockKey(projectId) });
  queryClient.invalidateQueries({ queryKey: ['project', projectId] });
  // Danh sách dự án mang cờ isInfoLocked cho form sửa
  queryClient.invalidateQueries({ queryKey: ['projects'] });
  queryClient.invalidateQueries({ queryKey: ['project_overview', projectId] });
  queryClient.invalidateQueries({ queryKey: ['project_positions', projectId] });
  queryClient.invalidateQueries({ queryKey: ['quotation_overview'] });
  queryClient.invalidateQueries({ queryKey: ['project_quotations', projectId] });
};

export const QUOTATION_CHANGED_MESSAGE = 'Nội dung đã đổi, xem lại rồi bấm Duyệt';

// Duyệt ngay từ bản nháp (trình rồi duyệt): cần cả cờ trình của bản ghi lẫn quyền quotation:approve
export const canApproveFromDraft = (
  quotation: Pick<QuotationOverviewItem, 'status' | '_can'>,
  hasApprovePermission: boolean,
): boolean => quotation.status === 'draft' && !!quotation._can?.submit && hasApprovePermission;
