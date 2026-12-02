import { BaseResponseWithPagination } from '@/components';
import type {
  PositionPriceRecalcRequest,
  PositionPriceRecalcResult,
  PriceBreakdown,
  PriceCalcRequest,
  PriceListImportCommitPayload,
  PriceListImportPreview,
  SupplierPriceActivateResponse,
  SupplierPriceCatalog,
  SupplierPriceContentPayload,
  SupplierPriceListBrief,
  SupplierPriceListCreatePayload,
  SupplierPriceListDetail,
  SupplierPriceListQueryParams,
  SupplierPriceListUpdatePayload,
  SupplierPriceValidationResult,
} from '@/types';
import { api } from '@/utils';
import { parseBlobError } from '@/utils/error';
import { downloadOrShareBlob, getFilenameFromContentDisposition } from '@/utils/file';

const BASE = '/api/v1/supplier-price-lists';

/** Tải tệp xlsx từ BE. Lỗi JSON của server về dạng Blob nên đọc lại để hiện đúng thông báo */
async function downloadExcel(url: string, fallbackName: string): Promise<void> {
  try {
    const response = await api.get(url, { responseType: 'blob' });
    const fileName = getFilenameFromContentDisposition(response.headers['content-disposition'], fallbackName);
    await downloadOrShareBlob(response.data, fileName);
  } catch (error: unknown) {
    throw await parseBlobError(error);
  }
}

export const getSupplierPriceLists = async (
  params?: SupplierPriceListQueryParams,
): Promise<BaseResponseWithPagination<SupplierPriceListBrief>> => {
  const response = await api.get(BASE, { params });
  return response.data;
};

export const getSupplierPriceList = async (id: number): Promise<SupplierPriceListDetail> => {
  const response = await api.get(`${BASE}/${id}`);
  return response.data;
};

export const createSupplierPriceList = async (payload: SupplierPriceListCreatePayload): Promise<SupplierPriceListDetail> => {
  const response = await api.post(BASE, payload);
  return response.data;
};

export const updateSupplierPriceList = async (
  id: number,
  payload: SupplierPriceListUpdatePayload,
): Promise<SupplierPriceListDetail> => {
  const response = await api.put(`${BASE}/${id}`, payload);
  return response.data;
};

/** Thay toàn bộ nội dung bản nháp; `revision` là khóa lạc quan (409 PRICE_LIST_REVISION_CONFLICT khi lệch) */
export const saveSupplierPriceListContent = async (
  id: number,
  payload: SupplierPriceContentPayload,
): Promise<SupplierPriceListDetail> => {
  const response = await api.put(`${BASE}/${id}/content`, payload);
  return response.data;
};

export const validateSupplierPriceList = async (id: number): Promise<SupplierPriceValidationResult> => {
  const response = await api.get(`${BASE}/${id}/validation`);
  return response.data;
};

export const activateSupplierPriceList = async (id: number): Promise<SupplierPriceActivateResponse> => {
  const response = await api.post(`${BASE}/${id}/activate`);
  return response.data;
};

export const archiveSupplierPriceList = async (id: number): Promise<SupplierPriceListDetail> => {
  const response = await api.post(`${BASE}/${id}/archive`);
  return response.data;
};

export const duplicateSupplierPriceList = async (id: number, name?: string): Promise<SupplierPriceListDetail> => {
  const response = await api.post(`${BASE}/${id}/duplicate`, { name: name || null });
  return response.data;
};

export const deleteSupplierPriceList = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

export const calculateSupplierPrice = async (id: number, payload: PriceCalcRequest): Promise<PriceBreakdown> => {
  const response = await api.post(`${BASE}/${id}/calculate`, payload);
  return response.data;
};

/** Catalog bảng giá đang hiệu lực của NCC (không có ô giá) */
export const getActiveSupplierPriceCatalog = async (supplierId: number): Promise<SupplierPriceCatalog> => {
  const response = await api.get(`${BASE}/active`, { params: { supplierId } });
  return response.data;
};

// ---------- Import / export Excel ----------
export const getPriceListImportTemplate = () => downloadExcel(`${BASE}/import/template`, 'mau_nhap_bang_gia_ncc.xlsx');

export const exportSupplierPriceList = (id: number) => downloadExcel(`${BASE}/${id}/export`, `bang_gia_ncc_${id}.xlsx`);

export const previewPriceListImport = async (supplierId: number, file: File): Promise<PriceListImportPreview> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post(`${BASE}/import/preview`, formData, { params: { supplierId } });
  return response.data;
};

export const commitPriceListImport = async (payload: PriceListImportCommitPayload): Promise<SupplierPriceListDetail> => {
  const response = await api.post(`${BASE}/import/commit`, payload);
  return response.data;
};

// ---------- Vị trí cửa ----------
export const recalculatePositionSupplierPrice = async (
  projectId: number,
  positionId: number,
  payload: PositionPriceRecalcRequest,
): Promise<PositionPriceRecalcResult> => {
  const response = await api.post(`/api/v1/projects/${projectId}/positions/${positionId}/supplier-price/recalculate`, payload);
  return response.data;
};
