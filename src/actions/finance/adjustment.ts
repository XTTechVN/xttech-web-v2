import api from '@/utils/api';
import type {
  AdjustmentWorkspace,
  DataListResponse,
  PendingReturnTax,
  PurchaseAdjustment,
  PurchaseAdjustmentDetail,
  PurchaseAdjustmentInput,
  PurchaseAdjustmentPreview,
  SettlementPostRequest,
  SettlementVoidRequest,
} from '@/types';

const ADJUSTMENTS = '/api/v1/finance/purchase-adjustments';

export const getAdjustmentWorkspace = async (taxInvoiceId: number): Promise<AdjustmentWorkspace> => {
  const response = await api.get<AdjustmentWorkspace>(`${ADJUSTMENTS}/workspace`, { params: { taxInvoiceId } });
  return response.data;
};

export const getPendingReturnTaxes = async (params: {
  supplierId?: number;
  offset: number;
  limit: number;
}): Promise<DataListResponse<PendingReturnTax>> => {
  const response = await api.get<DataListResponse<PendingReturnTax>>(`${ADJUSTMENTS}/pending-returns`, { params });
  return response.data;
};

export const previewPurchaseAdjustment = async (data: PurchaseAdjustmentInput, signal?: AbortSignal): Promise<PurchaseAdjustmentPreview> => {
  const response = await api.post<PurchaseAdjustmentPreview>(`${ADJUSTMENTS}/preview`, data, { signal });
  return response.data;
};

export const createPurchaseAdjustment = async (data: PurchaseAdjustmentInput): Promise<PurchaseAdjustmentDetail> => {
  const response = await api.post<PurchaseAdjustmentDetail>(ADJUSTMENTS, data);
  return response.data;
};

export const updatePurchaseAdjustment = async (id: number, data: PurchaseAdjustmentInput): Promise<PurchaseAdjustmentDetail> => {
  const response = await api.put<PurchaseAdjustmentDetail>(`${ADJUSTMENTS}/${id}`, data);
  return response.data;
};

export const deletePurchaseAdjustment = async (id: number): Promise<void> => {
  await api.delete(`${ADJUSTMENTS}/${id}`);
};

export const postPurchaseAdjustment = async (id: number, data: SettlementPostRequest): Promise<PurchaseAdjustment> => {
  const response = await api.post<PurchaseAdjustment>(`${ADJUSTMENTS}/${id}/post`, data);
  return response.data;
};

export const previewVoidPurchaseAdjustment = async (id: number): Promise<PurchaseAdjustmentPreview> => {
  const response = await api.post<PurchaseAdjustmentPreview>(`${ADJUSTMENTS}/${id}/void/preview`);
  return response.data;
};

export const voidPurchaseAdjustment = async (id: number, data: SettlementVoidRequest): Promise<PurchaseAdjustment> => {
  const response = await api.post<PurchaseAdjustment>(`${ADJUSTMENTS}/${id}/void`, data);
  return response.data;
};
