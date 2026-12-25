import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type { InventoryReconciliationParams, InventoryReconciliationResponse, ReconciliationDocument, ReconciliationDocumentParams } from '@/types';

const BASE = '/api/v1/finance/reports/inventory-reconciliation';

export const getInventoryReconciliation = async (
  params: InventoryReconciliationParams,
): Promise<InventoryReconciliationResponse> => {
  const response = await api.get<InventoryReconciliationResponse>(BASE, { params });
  return response.data;
};

export const getReconciliationDocuments = async (
  params: ReconciliationDocumentParams,
): Promise<BaseResponseWithPagination<ReconciliationDocument>> => {
  const response = await api.get<BaseResponseWithPagination<ReconciliationDocument>>(`${BASE}/documents`, { params });
  return response.data;
};
