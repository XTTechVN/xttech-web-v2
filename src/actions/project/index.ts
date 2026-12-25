import api from '@/utils/api';
import { downloadOrShareBlob, getFilenameFromContentDisposition } from '@/utils';
import type { BaseResponseWithPagination } from '@/components';
import type {
  ApexBatchReviewResult,
  ApexBatchUndoResult,
  ApexEditUndoResult,
  OutsourcedRfqExportParams,
  ProductionSheet,
  Project,
  ProjectCreate,
  ProjectDetail,
  ProjectDoorPosition,
  ProjectQueryParams,
  ProjectTechnicalSheetsParams,
  PublicTechnicalSheetsView,
  TechnicalSheetShareLink,
  ProjectUpdate,
  SupplierQuoteUpdatePayload,
} from '@/types';

export const getProjects = async (params?: ProjectQueryParams): Promise<BaseResponseWithPagination<Project>> => {
  try {
    const response = await api.get('/api/v1/projects', { params });
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error: unknown) {
    console.warn('API error getProjects', error);
    throw error;
  }
};

export const getProjectStats = async (params?: {
  userId?: string;
}): Promise<import('@/types').ProjectStatsResponse> => {
  try {
    const response = await api.get('/api/v1/projects/stats', { params });
    return response.data;
  } catch (error: unknown) {
    console.warn('API error getProjectStats', error);
    throw error;
  }
};

// snapshotItems backend lưu JSON thô (snake_case), chuyển key sang camelCase
const snakeToCamel = (key: string): string =>
  key.replace(/_([a-z0-9])/g, (_match, char: string) => char.toUpperCase());

const normalizeProjectQuotation = <T extends { snapshotItems?: unknown }>(quotation: T): T => ({
  ...quotation,
  snapshotItems: Array.isArray(quotation.snapshotItems)
    ? quotation.snapshotItems.map((item: Record<string, unknown>) =>
        Object.fromEntries(Object.entries(item).map(([key, value]) => [snakeToCamel(key), value])),
      )
    : [],
});

export const getProjectQuotations = async (
  projectId: number,
  params?: import('@/types').ProjectQuotationQueryParams,
): Promise<BaseResponseWithPagination<import('@/types').ProjectQuotationItem>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/quotations`, { params });
    const { items, meta } = response.data;
    return {
      items: (items || []).map(normalizeProjectQuotation),
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error: unknown) {
    console.warn('API error getProjectQuotations', error);
    throw error;
  }
};

export const previewProjectQuotation = async (
  projectId: number,
  data: import('@/types').ProjectQuotationPreviewRequest,
): Promise<import('@/types').ProjectQuotationPreviewResponse> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/quotations/preview`, data);
    return response.data;
  } catch (error) {
    console.warn('API error previewProjectQuotation', error);
    throw error;
  }
};

export const createProjectQuotationOfficial = async (
  projectId: number,
  data: import('@/types').ProjectQuotationCreatePayload,
): Promise<import('@/types').ProjectQuotationItem> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/quotations`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createProjectQuotationOfficial', error);
    throw error;
  }
};

export const getActiveProjectQuotation = async (
  projectId: number,
): Promise<import('@/types').ProjectQuotationDetail | null> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/quotations/active`);
    return normalizeProjectQuotation(response.data);
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return null;
    console.warn('API error getActiveProjectQuotation', error);
    throw error;
  }
};

export const getProjectQuotationSaveLock = async (
  projectId: number,
): Promise<import('@/types').ProjectQuotationSaveLock> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/quotations/save-lock`);
    return response.data;
  } catch (error) {
    console.warn('API error getProjectQuotationSaveLock', error);
    throw error;
  }
};

export const syncProjectQuotation = async (
  projectId: number,
  data: import('@/types').ProjectQuotationSyncPayload = {},
): Promise<import('@/types').ProjectQuotationDetail> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/quotations/sync`, data);
    return normalizeProjectQuotation(response.data);
  } catch (error) {
    console.warn('API error syncProjectQuotation', error);
    throw error;
  }
};

export const getProjectQuotation = async (
  projectId: number,
  quotationId: number,
): Promise<import('@/types').ProjectQuotationDetail> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/quotations/${quotationId}`);
    return normalizeProjectQuotation(response.data);
  } catch (error) {
    console.warn('API error getProjectQuotation', error);
    throw error;
  }
};

export const updateProjectQuotation = async (
  projectId: number,
  quotationId: number,
  data: import('@/types').ProjectQuotationUpdatePayload,
): Promise<import('@/types').ProjectQuotationItem> => {
  try {
    const response = await api.put(`/api/v1/projects/${projectId}/quotations/${quotationId}`, data);
    return response.data;
  } catch (error) {
    console.warn('API error updateProjectQuotation', error);
    throw error;
  }
};

export const deleteProjectQuotation = async (
  projectId: number,
  quotationId: number,
): Promise<void> => {
  try {
    await api.delete(`/api/v1/projects/${projectId}/quotations/${quotationId}`);
  } catch (error) {
    console.warn('API error deleteProjectQuotation', error);
    throw error;
  }
};

export const getProject = async (id: number): Promise<ProjectDetail> => {
  try {
    const response = await api.get(`/api/v1/projects/${id}`);
    return response.data;
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: unknown }; message?: string };
    console.error('API error getProject:', axiosError.response?.data || axiosError.message || error);
    throw error;
  }
};

export const createProject = async (data: ProjectCreate): Promise<Project> => {
  try {
    const response = await api.post('/api/v1/projects', data);
    return response.data;
  } catch (error: unknown) {
    console.warn('API error createProject', error);
    throw error;
  }
};

export const updateProject = async (id: number, data: ProjectUpdate): Promise<Project> => {
  try {
    const response = await api.put(`/api/v1/projects/${id}`, data);
    return response.data;
  } catch (error: unknown) {
    console.warn('API error updateProject', error);
    throw error;
  }
};

export const deleteProject = async (id: number): Promise<Project> => {
  try {
    const response = await api.delete(`/api/v1/projects/${id}`);
    return response.data;
  } catch (error: unknown) {
    console.warn('API error deleteProject', error);
    throw error;
  }
};

export const getProjectActivities = async (
  projectId: number,
  params?: import('@/types').ProjectActivityQueryParams,
): Promise<BaseResponseWithPagination<import('@/types').ProjectActivity>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/activities`, { params });
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error: unknown) {
    console.warn('API error getProjectActivities', error);
    throw error;
  }
};

export const getDoorPositionHistory = async (
  projectId: number,
  positionId: number,
  params: { offset: number; limit: number },
): Promise<BaseResponseWithPagination<import('@/types').DoorPositionHistoryItem>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/positions/${positionId}/history`, { params });
    return response.data;
  } catch (error: unknown) {
    console.warn('API error getDoorPositionHistory', error);
    throw error;
  }
};

// --- Module 002: Tầng & Vị trí cửa ---

export const getProjectFloors = async (
  projectId: number,
): Promise<import('@/types').ProjectFloor[]> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/floors`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.warn('API error getProjectFloors', error);
    throw error;
  }
};

export const createProjectFloor = async (
  projectId: number,
  data: import('@/types').ProjectFloorCreate,
): Promise<import('@/types').ProjectFloor> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/floors`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createProjectFloor', error);
    throw error;
  }
};

export const updateProjectFloor = async (
  projectId: number,
  floorId: number,
  data: import('@/types').ProjectFloorUpdate,
): Promise<import('@/types').ProjectFloor> => {
  try {
    const response = await api.put(`/api/v1/projects/${projectId}/floors/${floorId}`, data);
    return response.data;
  } catch (error) {
    console.warn('API error updateProjectFloor', error);
    throw error;
  }
};

export const deleteProjectFloor = async (
  projectId: number,
  floorId: number,
): Promise<void> => {
  try {
    await api.delete(`/api/v1/projects/${projectId}/floors/${floorId}`);
  } catch (error) {
    console.warn('API error deleteProjectFloor', error);
    throw error;
  }
};

export const getProjectPositions = async (
  projectId: number,
  params?: { floorId?: number; status?: string; offset?: number; limit?: number; search?: string },
): Promise<BaseResponseWithPagination<import('@/types').ProjectDoorPosition>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/positions`, { params });
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error) {
    console.warn('API error getProjectPositions', error);
    throw error;
  }
};

export const getProjectPosition = async (
  projectId: number,
  positionId: number,
): Promise<import('@/types').ProjectDoorPosition> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/positions/${positionId}`);
    return response.data;
  } catch (error) {
    console.warn('API error getProjectPosition', error);
    throw error;
  }
};

export const createProjectPosition = async (
  projectId: number,
  data: import('@/types').ProjectDoorPositionCreate,
): Promise<import('@/types').ProjectDoorPosition> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createProjectPosition', error);
    throw error;
  }
};

export const bulkCreateProjectPositions = async (
  projectId: number,
  data: import('@/types').ProjectDoorPositionBulkCreate,
): Promise<import('@/types').ProjectDoorPosition[]> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions/bulk`, data);
    return response.data;
  } catch (error) {
    console.warn('API error bulkCreateProjectPositions', error);
    throw error;
  }
};

export const updateProjectPosition = async (
  projectId: number,
  positionId: number,
  data: import('@/types').ProjectDoorPositionUpdate,
): Promise<import('@/types').ProjectDoorPosition> => {
  try {
    const response = await api.put(`/api/v1/projects/${projectId}/positions/${positionId}`, data);
    return response.data;
  } catch (error) {
    console.warn('API error updateProjectPosition', error);
    throw error;
  }
};

export const getProjectPositionBomStatus = async (
  projectId: number,
  positionId: number,
): Promise<import('@/types').PositionBomStatus> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/positions/${positionId}/bom-status`);
    return response.data;
  } catch (error) {
    console.warn('API error getProjectPositionBomStatus', error);
    throw error;
  }
};

export const refreshProjectPositionBom = async (
  projectId: number,
  positionId: number,
  data: { revision: number },
): Promise<import('@/types').PositionBomRefreshResponse> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions/${positionId}/refresh-bom`, data);
    return response.data;
  } catch (error) {
    console.warn('API error refreshProjectPositionBom', error);
    throw error;
  }
};

export const duplicateProjectPosition = async (
  projectId: number,
  positionId: number,
  data?: import('@/types').ProjectDoorPositionDuplicate,
): Promise<import('@/types').ProjectDoorPosition> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions/${positionId}/duplicate`, data || {});
    return response.data;
  } catch (error) {
    console.warn('API error duplicateProjectPosition', error);
    throw error;
  }
};

export const deleteProjectPosition = async (
  projectId: number,
  positionId: number,
): Promise<void> => {
  try {
    await api.delete(`/api/v1/projects/${projectId}/positions/${positionId}`);
  } catch (error) {
    console.warn('API error deleteProjectPosition', error);
    throw error;
  }
};

/** Xóa các cửa còn nguyên của một loạt APEX tạo; cửa đã sửa hoặc đã đi tiếp được giữ lại */
export const undoApexBatch = async (projectId: number, batchId: string): Promise<ApexBatchUndoResult> => {
  const response = await api.post<ApexBatchUndoResult>(`/api/v1/projects/${projectId}/positions/apex-batches/${batchId}/undo`);
  return response.data;
};

/** Trả các cửa APEX vừa sửa về thiết kế trước đó; cửa đã đổi tiếp được giữ nguyên */
export const undoApexEdit = async (projectId: number, editId: string): Promise<ApexEditUndoResult> => {
  const response = await api.post<ApexEditUndoResult>(`/api/v1/projects/${projectId}/positions/apex-edits/${editId}/undo`);
  return response.data;
};

/** Bỏ nhãn "chưa kiểm"; `positionIds` null là cả loạt */
export const reviewApexBatch = async (
  projectId: number,
  batchId: string,
  positionIds: number[] | null = null,
): Promise<ApexBatchReviewResult> => {
  const response = await api.post<ApexBatchReviewResult>(`/api/v1/projects/${projectId}/positions/apex-batches/${batchId}/review`, { positionIds });
  return response.data;
};

export const addProjectPositionGroupMembers = async (
  projectId: number,
  groupId: string,
  data: import('@/types').ProjectDoorPositionGroupMembersCreate,
): Promise<import('@/types').ProjectDoorPosition[]> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions/groups/${groupId}/members`, data);
    return response.data;
  } catch (error) {
    console.warn('API error addProjectPositionGroupMembers', error);
    throw error;
  }
};

export const duplicateProjectPositionGroup = async (
  projectId: number,
  groupId: string,
  data: import('@/types').ProjectDoorPositionGroupDuplicate,
): Promise<import('@/types').ProjectDoorPosition[]> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/positions/groups/${groupId}/duplicate`, data);
    return response.data;
  } catch (error) {
    console.warn('API error duplicateProjectPositionGroup', error);
    throw error;
  }
};

export const deleteProjectPositionGroup = async (
  projectId: number,
  groupId: string,
): Promise<import('@/types').ProjectDoorPositionGroupDeleteResult> => {
  try {
    const response = await api.delete(`/api/v1/projects/${projectId}/positions/groups/${groupId}`);
    return response.data;
  } catch (error) {
    console.warn('API error deleteProjectPositionGroup', error);
    throw error;
  }
};

export const detachProjectPosition = async (
  projectId: number,
  positionId: number,
): Promise<import('@/types').ProjectDoorPosition> => {
  try {
    const response = await api.put(`/api/v1/projects/${projectId}/positions/${positionId}/detach`);
    return response.data;
  } catch (error) {
    console.warn('API error detachProjectPosition', error);
    throw error;
  }
};

export const measureProjectPosition = async (
  projectId: number,
  positionId: number,
  data: import('@/types').MeasurePositionRequest,
): Promise<import('@/types').MeasurePositionResponse> => {
  try {
    const response = await api.put(`/api/v1/projects/${projectId}/positions/${positionId}/measure`, data);
    return response.data;
  } catch (error) {
    console.warn('API error measureProjectPosition', error);
    throw error;
  }
};

export const updateSupplierPositionQuote = async (
  projectId: number,
  positionId: number,
  payload: {
    data: SupplierQuoteUpdatePayload;
    file?: File | null;
  },
): Promise<ProjectDoorPosition> => {
  try {
    const formData = new FormData();
    formData.append('data', JSON.stringify(payload.data));
    if (payload.file) {
      formData.append('file', payload.file);
    }
    const response = await api.put(
      `/api/v1/projects/${projectId}/positions/${positionId}/supplier-quote`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data;
  } catch (error: unknown) {
    console.warn('API error updateSupplierPositionQuote', error);
    throw error;
  }
};

export const exportOutsourcedRfqExcel = async (
  projectId: number,
  params?: OutsourcedRfqExportParams,
): Promise<void> => {
  try {
    const query: Record<string, unknown> = {};
    if (params?.supplierId) query.supplierId = params.supplierId;
    if (params?.positionIds && params.positionIds.length > 0) query.positionIds = params.positionIds;

    const response = await api.get(`/api/v1/projects/${projectId}/positions/outsourced-rfq/excel`, {
      params: query,
      paramsSerializer: { indexes: null },
      responseType: 'blob',
    });
    const disposition = response.headers['content-disposition'];
    const fileName = getFilenameFromContentDisposition(
      disposition,
      `yeu_cau_bao_gia_cua_ncc_du_an_${projectId}.xlsx`,
    );
    await downloadOrShareBlob(response.data, fileName);
  } catch (error: unknown) {
    console.warn('API error exportOutsourcedRfqExcel', error);
    throw error;
  }
};

export const getProjectTechnicalSheets = async (
  projectId: number,
  params?: ProjectTechnicalSheetsParams,
): Promise<ProductionSheet[]> => {
  try {
    const query: Record<string, unknown> = {};
    if (params?.floorId !== undefined && params?.floorId !== null) {
      query.floorId = params.floorId;
    }
    if (params?.fulfillmentType) {
      query.fulfillmentType = params.fulfillmentType;
    }
    const response = await api.get(`/api/v1/projects/${projectId}/positions/technical-sheets`, {
      params: Object.keys(query).length > 0 ? query : undefined,
    });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error: unknown) {
    console.warn('API error getProjectTechnicalSheets', error);
    throw error;
  }
};

export const getTechnicalSheetShareLink = async (
  projectId: number,
): Promise<TechnicalSheetShareLink> => {
  const response = await api.get<TechnicalSheetShareLink>(
    `/api/v1/projects/${projectId}/positions/technical-sheets/share-link`,
  );
  return response.data;
};

// Trang công khai (không đăng nhập): xem hồ sơ kỹ thuật qua link chia sẻ
export const getPublicTechnicalSheets = async (
  token: string,
): Promise<PublicTechnicalSheetsView> => {
  const response = await api.get<PublicTechnicalSheetsView>(
    `/api/v1/public/technical-sheets/${encodeURIComponent(token)}`,
  );
  return response.data;
};

// --- Module 004: Hợp đồng & Sổ cái thanh toán ---

// Thông tin Bên B cho bản xem trước khi đang lập hợp đồng
export const getContractSellerInfo = async (projectId: number): Promise<import('@/types').CompanyInfo> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/contracts/seller-info`);
    return response.data;
  } catch (error) {
    console.warn('API error getContractSellerInfo', error);
    throw error;
  }
};

export const getProjectContracts = async (
  projectId: number,
  params?: { kind?: 'main' | 'appendix'; status?: string; limit?: number },
): Promise<BaseResponseWithPagination<import('@/types').ProjectContractItem>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/contracts`, {
      params: { limit: 100, ...params },
    });
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error) {
    console.warn('API error getProjectContracts', error);
    throw error;
  }
};

export const createProjectContract = async (
  projectId: number,
  data: import('@/types').ContractCreatePayload,
): Promise<import('@/types').ProjectContractItem> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/contracts`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createProjectContract', error);
    throw error;
  }
};

export const updateProjectContract = async (
  projectId: number,
  contractId: number,
  data: import('@/types').ContractUpdatePayload,
): Promise<import('@/types').ProjectContractItem> => {
  try {
    const response = await api.patch(`/api/v1/projects/${projectId}/contracts/${contractId}`, data);
    return response.data;
  } catch (error) {
    console.warn('API error updateProjectContract', error);
    throw error;
  }
};

export const cancelProjectContract = async (
  projectId: number,
  contractId: number,
  data: import('@/types').ContractCancelPayload = {},
): Promise<import('@/types').ProjectContractItem> => {
  try {
    const response = await api.post(
      `/api/v1/projects/${projectId}/contracts/${contractId}/cancel`,
      data,
    );
    return response.data;
  } catch (error) {
    console.warn('API error cancelProjectContract', error);
    throw error;
  }
};

export const signProjectContract = async (
  projectId: number,
  contractId: number,
  data: { contractDate?: string; contractFileUrl?: string; note?: string } = {},
): Promise<import('@/types').ProjectContractItem> => {
  try {
    const response = await api.post(
      `/api/v1/projects/${projectId}/contracts/${contractId}/sign`,
      data,
    );
    return response.data;
  } catch (error) {
    console.warn('API error signProjectContract', error);
    throw error;
  }
};

export const getProjectLedgerSummary = async (
  projectId: number,
): Promise<import('@/types').ProjectLedgerSummary> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/payments/ledger-summary`);
    return response.data;
  } catch (error) {
    console.warn('API error getProjectLedgerSummary', error);
    throw error;
  }
};

export const getProjectPaymentTransactions = async (
  projectId: number,
): Promise<BaseResponseWithPagination<import('@/types').PaymentTransactionItem>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/payments/transactions`);
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 20,
        next: meta?.next ?? false,
      },
    };
  } catch (error) {
    console.warn('API error getProjectPaymentTransactions', error);
    throw error;
  }
};

export const createPaymentTransaction = async (
  projectId: number,
  data: import('@/types').PaymentTransactionCreatePayload,
): Promise<import('@/types').PaymentTransactionItem> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/payments/transactions`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createPaymentTransaction', error);
    throw error;
  }
};

export const reversePaymentTransaction = async (
  projectId: number,
  data: import('@/types').PaymentTransactionReversalPayload,
): Promise<import('@/types').PaymentTransactionItem> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/payments/transactions/reversal`, data);
    return response.data;
  } catch (error) {
    console.warn('API error reversePaymentTransaction', error);
    throw error;
  }
};

// --- Module 005: Sản xuất, KCS & Tiến độ ---

export const getProductionOrders = async (
  projectId: number,
): Promise<BaseResponseWithPagination<import('@/types').ProductionOrder>> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/production-orders`);
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 20,
        next: meta?.next ?? false,
      },
    };
  } catch (error) {
    console.warn('API error getProductionOrders', error);
    throw error;
  }
};

export const createProductionOrder = async (
  projectId: number,
  data: import('@/types').ProductionOrderCreatePayload,
): Promise<import('@/types').ProductionOrder> => {
  try {
    const response = await api.post(`/api/v1/projects/${projectId}/production-orders`, data);
    return response.data;
  } catch (error) {
    console.warn('API error createProductionOrder', error);
    throw error;
  }
};

export const cancelProductionOrder = async (
  projectId: number,
  orderId: number,
  note?: string,
): Promise<void> => {
  try {
    await api.post(`/api/v1/projects/${projectId}/production-orders/${orderId}/cancel`, {
      note: note || undefined,
    });
  } catch (error) {
    console.warn('API error cancelProductionOrder', error);
    throw error;
  }
};

export const getCancelOrderPreview = async (
  projectId: number,
  orderId: number,
): Promise<import('@/types').CancelOrderPreview> => {
  try {
    const response = await api.get(
      `/api/v1/projects/${projectId}/production-orders/${orderId}/cancel-preview`,
    );
    return response.data;
  } catch (error) {
    console.warn('API error getCancelOrderPreview', error);
    throw error;
  }
};

export const checkProductionOrderItems = async (
  projectId: number,
  orderId: number,
  data: { completedItemIds: number[]; kcsNotes?: string },
): Promise<import('@/types').ProductionOrder> => {
  try {
    const response = await api.put(
      `/api/v1/projects/${projectId}/production-orders/${orderId}/check-items`,
      data,
    );
    return response.data;
  } catch (error) {
    console.warn('API error checkProductionOrderItems', error);
    throw error;
  }
};

export const getProjectProgressMatrix = async (
  projectId: number,
): Promise<import('@/types').ProjectProgressMatrix> => {
  try {
    const response = await api.get(`/api/v1/projects/${projectId}/progress-matrix`);
    return response.data;
  } catch (error) {
    console.warn('API error getProjectProgressMatrix', error);
    throw error;
  }
};

export const getProjectQuotationSheet = async (
  projectId: number,
  quotationId: number,
  accessoryMode?: import('@/types').QuotationAccessoryMode,
): Promise<import('@/types').QuotationSheet> => {
  try {
    const response = await api.get(
      `/api/v1/projects/${projectId}/quotations/${quotationId}/sheet`,
      { params: { accessory_mode: accessoryMode } },
    );
    return response.data;
  } catch (error) {
    console.warn('API error getProjectQuotationSheet', error);
    throw error;
  }
};

export const exportProjectQuotationExcel = async (
  projectId: number,
  quotationId: number,
  filename: string,
  accessoryMode?: import('@/types').QuotationAccessoryMode,
): Promise<void> => {
  try {
    const response = await api.get(
      `/api/v1/projects/${projectId}/quotations/${quotationId}/export-excel`,
      { params: { accessory_mode: accessoryMode }, responseType: 'blob' },
    );
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.warn('API error exportProjectQuotationExcel', error);
    throw error;
  }
};

export const getProjectQuotationMaterialAnalysis = async (
  projectId: number,
  quotationId: number,
): Promise<import('@/types').QuotationMaterialAnalysisResponse> => {
  try {
    const response = await api.get(
      `/api/v1/projects/${projectId}/quotations/${quotationId}/material-analysis`,
    );
    return response.data;
  } catch (error) {
    console.warn('API error getProjectQuotationMaterialAnalysis', error);
    throw error;
  }
};

export * from './manufacture';

export * from './handover';

export * from './quotation-approval';

export * from './position-preview';

export * from './cost-reconciliation';
