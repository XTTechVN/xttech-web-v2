import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type {
  FixedAsset,
  FixedAssetAdjustPayload,
  FixedAssetCreate,
  FixedAssetDepreciationExecutePayload,
  FixedAssetDepreciationPeriodRequest,
  FixedAssetDepreciationPreview,
  FixedAssetDepreciationReport,
  FixedAssetDepreciationReportQueryParams,
  FixedAssetDepreciationRun,
  FixedAssetDepreciationRunQueryParams,
  FixedAssetDisposalPreview,
  FixedAssetDisposePayload,
  FixedAssetQueryParams,
  FixedAssetReconciliation,
  FixedAssetReconciliationQueryParams,
  FixedAssetRegisterQueryParams,
  FixedAssetRegisterReport,
  FixedAssetReverseDisposalPayload,
  FixedAssetRunVoidPayload,
  FixedAssetSchedule,
  FixedAssetScheduleDraft,
  FixedAssetSummary,
  FixedAssetUpdate,
} from '@/types';

const FIXED_ASSET_BASE = '/api/v1/finance/fixed-assets';

interface RawPagedResponse<T> {
  items?: T[];
  meta?: { total?: number; offset?: number; limit?: number; next?: boolean };
}

// Backend trả `{ items, meta }`; chấp nhận cả mảng trần để không vỡ giao diện nếu danh sách không phân trang
const normalizeList = <T>(raw: RawPagedResponse<T> | T[]): BaseResponseWithPagination<T> => {
  if (Array.isArray(raw)) {
    return { items: raw, meta: { total: raw.length, offset: 0, limit: raw.length, next: false } };
  }
  return {
    items: raw?.items || [],
    meta: {
      total: raw?.meta?.total ?? 0,
      offset: raw?.meta?.offset ?? 0,
      limit: raw?.meta?.limit ?? 20,
      next: raw?.meta?.next ?? false,
    },
  };
};

// ----- 1. Danh mục tài sản -----
export const getFixedAssets = async (
  params?: FixedAssetQueryParams,
): Promise<BaseResponseWithPagination<FixedAsset>> => {
  const response = await api.get(FIXED_ASSET_BASE, { params });
  return normalizeList<FixedAsset>(response.data);
};

export const getFixedAssetSummary = async (): Promise<FixedAssetSummary> => {
  const response = await api.get<FixedAssetSummary>(`${FIXED_ASSET_BASE}/summary`);
  return response.data;
};

/** Xem lịch khấu hao từ dữ liệu nháp (không lưu) */
export const previewFixedAssetSchedule = async (
  draft: FixedAssetScheduleDraft,
): Promise<FixedAssetSchedule> => {
  const response = await api.post<FixedAssetSchedule>(`${FIXED_ASSET_BASE}/schedule-preview`, draft);
  return response.data;
};

export const createFixedAsset = async (data: FixedAssetCreate): Promise<FixedAsset> => {
  const response = await api.post<FixedAsset>(FIXED_ASSET_BASE, data);
  return response.data;
};

export const getFixedAsset = async (assetId: number): Promise<FixedAsset> => {
  const response = await api.get<FixedAsset>(`${FIXED_ASSET_BASE}/${assetId}`);
  return response.data;
};

export const updateFixedAsset = async (
  assetId: number,
  data: FixedAssetUpdate,
): Promise<FixedAsset> => {
  const response = await api.put<FixedAsset>(`${FIXED_ASSET_BASE}/${assetId}`, data);
  return response.data;
};

export const deleteFixedAsset = async (assetId: number): Promise<void> => {
  await api.delete(`${FIXED_ASSET_BASE}/${assetId}`);
};

export const getFixedAssetSchedule = async (assetId: number): Promise<FixedAssetSchedule> => {
  const response = await api.get<FixedAssetSchedule>(`${FIXED_ASSET_BASE}/${assetId}/schedule`);
  return response.data;
};

// ----- 2. Điều chỉnh, thanh lý -----
export const adjustFixedAsset = async (
  assetId: number,
  payload: FixedAssetAdjustPayload,
): Promise<FixedAsset> => {
  const response = await api.post<FixedAsset>(`${FIXED_ASSET_BASE}/${assetId}/adjust`, payload);
  return response.data;
};

export const previewFixedAssetDisposal = async (
  assetId: number,
  payload: FixedAssetDisposePayload,
): Promise<FixedAssetDisposalPreview> => {
  const response = await api.post<FixedAssetDisposalPreview>(
    `${FIXED_ASSET_BASE}/${assetId}/dispose-preview`,
    payload,
  );
  return response.data;
};

export const disposeFixedAsset = async (
  assetId: number,
  payload: FixedAssetDisposePayload,
): Promise<FixedAsset> => {
  const response = await api.post<FixedAsset>(`${FIXED_ASSET_BASE}/${assetId}/dispose`, payload);
  return response.data;
};

export const reverseFixedAssetDisposal = async (
  assetId: number,
  payload: FixedAssetReverseDisposalPayload,
): Promise<FixedAsset> => {
  const response = await api.post<FixedAsset>(`${FIXED_ASSET_BASE}/${assetId}/reverse-disposal`, payload);
  return response.data;
};

// ----- 3. Khấu hao kỳ -----
export const previewFixedAssetDepreciation = async (
  payload: FixedAssetDepreciationPeriodRequest,
): Promise<FixedAssetDepreciationPreview> => {
  const response = await api.post<FixedAssetDepreciationPreview>(
    `${FIXED_ASSET_BASE}/depreciation/preview`,
    payload,
  );
  return response.data;
};

export const executeFixedAssetDepreciation = async (
  payload: FixedAssetDepreciationExecutePayload,
): Promise<FixedAssetDepreciationRun> => {
  const response = await api.post<FixedAssetDepreciationRun>(
    `${FIXED_ASSET_BASE}/depreciation/execute`,
    payload,
  );
  return response.data;
};

export const getFixedAssetDepreciationRuns = async (
  params?: FixedAssetDepreciationRunQueryParams,
): Promise<BaseResponseWithPagination<FixedAssetDepreciationRun>> => {
  const response = await api.get(`${FIXED_ASSET_BASE}/depreciation/runs`, { params });
  return normalizeList<FixedAssetDepreciationRun>(response.data);
};

export const voidFixedAssetDepreciationRun = async (
  runId: number,
  payload: FixedAssetRunVoidPayload,
): Promise<FixedAssetDepreciationRun> => {
  const response = await api.post<FixedAssetDepreciationRun>(
    `${FIXED_ASSET_BASE}/depreciation/runs/${runId}/void`,
    payload,
  );
  return response.data;
};

// ----- 4. Báo cáo -----
export const getFixedAssetRegisterReport = async (
  params?: FixedAssetRegisterQueryParams,
): Promise<FixedAssetRegisterReport> => {
  const response = await api.get<FixedAssetRegisterReport>(`${FIXED_ASSET_BASE}/reports/register`, {
    params,
  });
  return response.data;
};

export const getFixedAssetDepreciationReport = async (
  params: FixedAssetDepreciationReportQueryParams,
): Promise<FixedAssetDepreciationReport> => {
  const response = await api.get<FixedAssetDepreciationReport>(
    `${FIXED_ASSET_BASE}/reports/depreciation-schedule`,
    { params },
  );
  return response.data;
};

export const getFixedAssetReconciliation = async (
  params?: FixedAssetReconciliationQueryParams,
): Promise<FixedAssetReconciliation> => {
  const response = await api.get<FixedAssetReconciliation>(
    `${FIXED_ASSET_BASE}/reports/reconciliation`,
    { params },
  );
  return response.data;
};
