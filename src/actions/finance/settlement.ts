import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type {
  LineMappingRequest,
  PurchaseSettlement,
  PurchaseSettlementDetail,
  SettlementInput,
  SettlementPeriodCheck,
  SettlementPostRequest,
  SettlementPreview,
  SettlementQueryParams,
  SettlementVoidRequest,
  SettlementWorkspace,
  SupplierItemMapping,
  SupplierItemMappingQueryParams,
  TaxInvoice,
  TaxInvoiceLines,
} from '@/types';

const BASE = '/api/v1/finance';

export const getTaxInvoiceLines = async (invoiceId: number): Promise<TaxInvoiceLines> => {
  const response = await api.get<TaxInvoiceLines>(`${BASE}/tax-invoices/${invoiceId}/lines`);
  return response.data;
};

export const updateTaxInvoiceLineMapping = async (
  invoiceId: number,
  data: LineMappingRequest,
): Promise<TaxInvoiceLines> => {
  const response = await api.put<TaxInvoiceLines>(`${BASE}/tax-invoices/${invoiceId}/lines/mapping`, data);
  return response.data;
};

export const reparseTaxInvoiceLines = async (invoiceId: number): Promise<TaxInvoiceLines> => {
  const response = await api.post<TaxInvoiceLines>(`${BASE}/tax-invoices/${invoiceId}/lines/reparse`);
  return response.data;
};

export const getSupplierItemMappings = async (
  params: SupplierItemMappingQueryParams,
): Promise<BaseResponseWithPagination<SupplierItemMapping>> => {
  const response = await api.get<BaseResponseWithPagination<SupplierItemMapping>>(`${BASE}/supplier-item-mappings`, { params });
  return response.data;
};

export const deleteSupplierItemMapping = async (mappingId: number): Promise<void> => {
  await api.delete(`${BASE}/supplier-item-mappings/${mappingId}`);
};

export const getTaxInvoice = async (invoiceId: number): Promise<TaxInvoice> => {
  const response = await api.get<TaxInvoice>(`${BASE}/tax-invoices/${invoiceId}`);
  return response.data;
};

const SETTLEMENTS = `${BASE}/purchase-settlements`;

export const getPurchaseSettlements = async (
  params: SettlementQueryParams,
): Promise<BaseResponseWithPagination<PurchaseSettlement>> => {
  const response = await api.get<BaseResponseWithPagination<PurchaseSettlement>>(SETTLEMENTS, { params });
  return response.data;
};

export const getSettlementWorkspace = async (taxInvoiceId: number): Promise<SettlementWorkspace> => {
  const response = await api.get<SettlementWorkspace>(`${SETTLEMENTS}/workspace`, { params: { taxInvoiceId } });
  return response.data;
};

/** `yearEndInventoryOnly`: tháng không phải cuối năm tài chính thì bỏ qua đối soát kho (tốn thời gian) */
export const getSettlementPeriodCheck = async (
  year: number,
  month: number,
  yearEndInventoryOnly = false,
): Promise<SettlementPeriodCheck> => {
  const response = await api.get<SettlementPeriodCheck>(`${SETTLEMENTS}/period-check`, { params: { year, month, yearEndInventoryOnly } });
  return response.data;
};

export const previewPurchaseSettlement = async (data: SettlementInput, signal?: AbortSignal): Promise<SettlementPreview> => {
  const response = await api.post<SettlementPreview>(`${SETTLEMENTS}/preview`, data, { signal });
  return response.data;
};

export const createPurchaseSettlement = async (data: SettlementInput): Promise<PurchaseSettlementDetail> => {
  const response = await api.post<PurchaseSettlementDetail>(SETTLEMENTS, data);
  return response.data;
};

export const updatePurchaseSettlement = async (id: number, data: SettlementInput): Promise<PurchaseSettlementDetail> => {
  const response = await api.put<PurchaseSettlementDetail>(`${SETTLEMENTS}/${id}`, data);
  return response.data;
};

export const deletePurchaseSettlement = async (id: number): Promise<void> => {
  await api.delete(`${SETTLEMENTS}/${id}`);
};

export const postPurchaseSettlement = async (id: number, data: SettlementPostRequest): Promise<PurchaseSettlement> => {
  const response = await api.post<PurchaseSettlement>(`${SETTLEMENTS}/${id}/post`, data);
  return response.data;
};

export const previewVoidPurchaseSettlement = async (id: number): Promise<SettlementPreview> => {
  const response = await api.post<SettlementPreview>(`${SETTLEMENTS}/${id}/void/preview`);
  return response.data;
};

export const voidPurchaseSettlement = async (id: number, data: SettlementVoidRequest): Promise<PurchaseSettlement> => {
  const response = await api.post<PurchaseSettlement>(`${SETTLEMENTS}/${id}/void`, data);
  return response.data;
};

/** Gỡ chứng từ thuế còn giữ sau khi hủy đối chiếu */
export const releaseSettlementTaxVoucher = async (id: number, data: { reason: string }): Promise<PurchaseSettlement> => {
  const response = await api.post<PurchaseSettlement>(`${SETTLEMENTS}/${id}/release-tax-voucher`, data);
  return response.data;
};
