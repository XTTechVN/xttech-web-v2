import api from '@/utils/api';
import type {
  DataListResponse,
  FreightReceipt,
  FreightReceiptQueryParams,
  FreightWorkspace,
  PurchaseFreight,
  PurchaseFreightDetail,
  PurchaseFreightInput,
  PurchaseFreightPreview,
  SettlementPostRequest,
  SettlementVoidRequest,
} from '@/types';

const FREIGHTS = '/api/v1/finance/purchase-freights';

export const getFreightWorkspace = async (taxInvoiceId: number): Promise<FreightWorkspace> => {
  const response = await api.get<FreightWorkspace>(`${FREIGHTS}/workspace`, { params: { taxInvoiceId } });
  return response.data;
};

export const getFreightReceipts = async (params: FreightReceiptQueryParams): Promise<DataListResponse<FreightReceipt>> => {
  const response = await api.get<DataListResponse<FreightReceipt>>(`${FREIGHTS}/receipts`, { params });
  return response.data;
};

export const previewPurchaseFreight = async (data: PurchaseFreightInput, signal?: AbortSignal): Promise<PurchaseFreightPreview> => {
  const response = await api.post<PurchaseFreightPreview>(`${FREIGHTS}/preview`, data, { signal });
  return response.data;
};

export const createPurchaseFreight = async (data: PurchaseFreightInput): Promise<PurchaseFreightDetail> => {
  const response = await api.post<PurchaseFreightDetail>(FREIGHTS, data);
  return response.data;
};

export const updatePurchaseFreight = async (id: number, data: PurchaseFreightInput): Promise<PurchaseFreightDetail> => {
  const response = await api.put<PurchaseFreightDetail>(`${FREIGHTS}/${id}`, data);
  return response.data;
};

export const deletePurchaseFreight = async (id: number): Promise<void> => {
  await api.delete(`${FREIGHTS}/${id}`);
};

export const postPurchaseFreight = async (id: number, data: SettlementPostRequest): Promise<PurchaseFreight> => {
  const response = await api.post<PurchaseFreight>(`${FREIGHTS}/${id}/post`, data);
  return response.data;
};

export const previewVoidPurchaseFreight = async (id: number): Promise<PurchaseFreightPreview> => {
  const response = await api.post<PurchaseFreightPreview>(`${FREIGHTS}/${id}/void/preview`);
  return response.data;
};

export const voidPurchaseFreight = async (id: number, data: SettlementVoidRequest): Promise<PurchaseFreight> => {
  const response = await api.post<PurchaseFreight>(`${FREIGHTS}/${id}/void`, data);
  return response.data;
};
