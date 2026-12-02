'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getAccounts,
  getCostItems,
  getFixedAsset,
  getFixedAssetDepreciationReport,
  getFixedAssetDepreciationRuns,
  getFixedAssetReconciliation,
  getFixedAssetRegisterReport,
  getFixedAssetSchedule,
  getFixedAssetSummary,
  getFixedAssets,
  previewFixedAssetDepreciation,
  previewFixedAssetSchedule,
} from '@/actions/finance';
import { getCustomers } from '@/actions/customer';
import { getDepartments } from '@/actions/department';
import { getProjects } from '@/actions/project';
import { getWarehouseSuppliers } from '@/actions/warehouse';
import { useCan } from '@/hooks/use-can';
import useDebounce from '@/hooks/use-debounce';
import type {
  Customer,
  Department,
  FixedAssetDepreciationReportQueryParams,
  FixedAssetDepreciationRunQueryParams,
  FixedAssetQueryParams,
  FixedAssetReconciliationQueryParams,
  FixedAssetRegisterQueryParams,
  FixedAssetScheduleDraft,
  Project,
  WarehouseSupplier,
} from '@/types';

// Mọi khóa nằm dưới `['finance']` nên `invalidateQueries({ queryKey: ['finance'] })` của shell tự làm tươi
const ROOT = ['finance', 'fixed-assets'] as const;

export const FIXED_ASSET_KEYS = {
  all: ROOT,
  list: (params: FixedAssetQueryParams) => [...ROOT, 'list', params] as const,
  detail: (id: number) => [...ROOT, 'detail', id] as const,
  summary: [...ROOT, 'summary'] as const,
  schedule: (id: number) => [...ROOT, 'schedule', id] as const,
  schedulePreview: (draft: FixedAssetScheduleDraft | null) => [...ROOT, 'schedule-preview', draft] as const,
  runs: (params: FixedAssetDepreciationRunQueryParams) => [...ROOT, 'runs', params] as const,
  depreciationPreview: (year: number, month: number) =>
    [...ROOT, 'depreciation-preview', year, month] as const,
  reconciliation: (params: FixedAssetReconciliationQueryParams) => [...ROOT, 'reconciliation', params] as const,
  register: (params: FixedAssetRegisterQueryParams) => [...ROOT, 'register', params] as const,
  depreciationReport: (params: FixedAssetDepreciationReportQueryParams) =>
    [...ROOT, 'depreciation-report', params] as const,
};

export function useFixedAssets(params: FixedAssetQueryParams, enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.list(params),
    queryFn: () => getFixedAssets(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useFixedAssetSummary(enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.summary,
    queryFn: getFixedAssetSummary,
    enabled,
  });
}

export function useFixedAsset(assetId: number | null) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.detail(assetId ?? 0),
    queryFn: () => getFixedAsset(assetId as number),
    enabled: assetId !== null,
  });
}

export function useFixedAssetSchedule(assetId: number | null) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.schedule(assetId ?? 0),
    queryFn: () => getFixedAssetSchedule(assetId as number),
    enabled: assetId !== null,
  });
}

/**
 * Lịch khấu hao dự kiến từ dữ liệu nháp: gọi sau khi người dùng ngừng gõ 500ms.
 * Truyền `null` khi form chưa đủ dữ liệu để tính. `draft` nên được bọc `useMemo` ở nơi gọi.
 */
export function useFixedAssetSchedulePreview(draft: FixedAssetScheduleDraft | null) {
  const debounced = useDebounce(draft, 500);
  const query = useQuery({
    queryKey: FIXED_ASSET_KEYS.schedulePreview(debounced),
    queryFn: () => previewFixedAssetSchedule(debounced as FixedAssetScheduleDraft),
    enabled: debounced !== null,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 30_000,
  });
  // Đang chờ debounce: báo đang tính để khung lịch không nhấp nháy dữ liệu cũ
  return { ...query, isCalculating: draft !== debounced || query.isFetching };
}

export function useDepreciationRuns(params: FixedAssetDepreciationRunQueryParams, enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.runs(params),
    queryFn: () => getFixedAssetDepreciationRuns(params),
    enabled,
  });
}

/** Xem trước khấu hao của một kỳ (dùng cho cảnh báo ở panel phân bổ chi phí chung) */
export function useDepreciationPreviewQuery(year: number, month: number, enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.depreciationPreview(year, month),
    queryFn: () => previewFixedAssetDepreciation({ year, month }),
    enabled,
    retry: false,
    staleTime: 30_000,
  });
}

export function useFixedAssetReconciliation(params: FixedAssetReconciliationQueryParams, enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.reconciliation(params),
    queryFn: () => getFixedAssetReconciliation(params),
    enabled,
  });
}

export function useFixedAssetRegister(params: FixedAssetRegisterQueryParams, enabled = true) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.register(params),
    queryFn: () => getFixedAssetRegisterReport(params),
    enabled,
  });
}

export function useFixedAssetDepreciationReport(
  params: FixedAssetDepreciationReportQueryParams,
  enabled = true,
) {
  return useQuery({
    queryKey: FIXED_ASSET_KEYS.depreciationReport(params),
    queryFn: () => getFixedAssetDepreciationReport(params),
    enabled,
  });
}

const asItems = <T>(raw: unknown): T[] => {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && 'items' in raw && Array.isArray(raw.items)) return raw.items as T[];
  return [];
};

/**
 * Danh mục dùng cho form tài sản và thanh lý: bộ phận, công trình, nhà cung cấp, khoản mục, tài khoản.
 * Dùng chung khóa với màn lập chứng từ nên không tải lại; chỉ gọi danh mục mà người dùng đủ quyền đọc.
 */
export function useFixedAssetLookups(enabled = true, withCustomers = false) {
  const { can } = useCan();
  const { data: departmentsRes } = useQuery({
    queryKey: ['finance', 'lookups', 'departments'],
    queryFn: () => getDepartments({ limit: 100 }),
    enabled: enabled && can('department:read'),
    staleTime: 60_000,
  });
  const { data: projectsRes } = useQuery({
    queryKey: ['finance', 'lookups', 'projects'],
    queryFn: () => getProjects({ limit: 200 }),
    enabled: enabled && can('project:read'),
    staleTime: 60_000,
  });
  const { data: suppliersRes } = useQuery({
    queryKey: ['finance', 'lookups', 'suppliers'],
    queryFn: () => getWarehouseSuppliers({ limit: 200 }),
    enabled: enabled && can('warehouse_supplier:read'),
    staleTime: 60_000,
  });
  const { data: customersRes } = useQuery({
    queryKey: ['finance', 'lookups', 'customers'],
    queryFn: () => getCustomers({ limit: 200 }),
    enabled: enabled && withCustomers && can('customer:read'),
    staleTime: 60_000,
  });
  const { data: costItemsRes } = useQuery({
    queryKey: ['finance', 'cost-items', 'all'],
    queryFn: () => getCostItems({ limit: 200 }),
    enabled,
    staleTime: 60_000,
  });
  const { data: accountsRes } = useQuery({
    queryKey: ['finance', 'accounts', 'all'],
    queryFn: () => getAccounts({ limit: 500 }),
    enabled,
    staleTime: 60_000,
  });

  return {
    departments: asItems<Department>(departmentsRes),
    projects: asItems<Project>(projectsRes),
    suppliers: asItems<WarehouseSupplier>(suppliersRes),
    customers: asItems<Customer>(customersRes),
    costItems: costItemsRes?.items ?? [],
    accounts: accountsRes?.items ?? [],
  };
}
