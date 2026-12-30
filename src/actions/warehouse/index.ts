import api from '@/utils/api';
import { downloadOrShareBlob, getFilenameFromContentDisposition, parseBlobError } from '@/utils';
import type { BaseResponseWithPagination } from '@/components';
import {
  WarehouseSupplier,
  WarehouseSupplierCreatePayload,
  WarehouseItem,
  WarehouseItemCreatePayload,
  WarehouseOffcut,
  WarehouseOffcutCreatePayload,
  WarehouseReceipt,
  WarehouseReceiptCreatePayload,
  ReceiptCatalog,
  ReceiptReturnCreatePayload,
  ApplyProfilePricesPayload,
  ApplyProfilePricesResult,
  ShortageCheckResponse,
  GlassOrder,
  GlassOrderListItem,
  GlassOrderListParams,
  GlassOrderPurchaseInfoPayload,
  GlassOrderReceivePayload,
  GlassOrderSendPayload,
  GlassOrderGeneratePayload,
  GlassPanePreviewItem,
  GlassOrderCreatePayload,
  SupplierDetailAnalyticsResponse,
  WarehouseItemHistoryParams,
  WarehouseItemHistoryResponse,
  WarehouseStockReportParams,
  WarehouseStockReportQueryParams,
  WarehouseStockReportResponse,
  WarehouseStockReportLinesParams,
  WarehouseStockReportLinesResponse,
  StockCountCreatePayload,
  StockCountResponse,
  Letterhead,
} from '@/types';

// Đầu phiếu kho: thông tin doanh nghiệp, không kèm ngân hàng và con dấu
export async function getWarehouseLetterhead(): Promise<Letterhead> {
  const response = await api.get('/api/v1/warehouse/letterhead');
  return response.data;
}

// =========================================================================
// 1. SUPPLIERS
// =========================================================================
export async function getWarehouseSuppliers(params?: {
  supplier_type?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}): Promise<BaseResponseWithPagination<WarehouseSupplier>> {
  const response = await api.get('/api/v1/warehouse/suppliers', { params });
  return {
    items: response.data?.items || [],
    meta: response.data?.meta || { total: 0, offset: 0, limit: 10, next: false },
  };
}

export async function createWarehouseSupplier(
  payload: WarehouseSupplierCreatePayload
): Promise<WarehouseSupplier> {
  const response = await api.post('/api/v1/warehouse/suppliers', payload);
  return response.data;
}

export async function updateWarehouseSupplier(
  supplierId: number,
  payload: Partial<WarehouseSupplierCreatePayload>
): Promise<WarehouseSupplier> {
  const response = await api.put(`/api/v1/warehouse/suppliers/${supplierId}`, payload);
  return response.data;
}

export async function deleteWarehouseSupplier(supplierId: number): Promise<void> {
  await api.delete(`/api/v1/warehouse/suppliers/${supplierId}`);
}

export async function getWarehouseSupplierAnalytics(
  supplierId: number
): Promise<SupplierDetailAnalyticsResponse> {
  const response = await api.get(`/api/v1/warehouse/suppliers/${supplierId}/analytics`);
  return response.data;
}

// =========================================================================
// 2. WAREHOUSE ITEMS
// =========================================================================
export async function getWarehouseItems(params?: {
  item_type?: string;
  is_low_stock?: boolean;
  limit?: number;
  offset?: number;
}): Promise<BaseResponseWithPagination<WarehouseItem>> {
  const response = await api.get('/api/v1/warehouse/items', { params });
  return {
    items: response.data?.items || [],
    meta: response.data?.meta || { total: 0, offset: 0, limit: 10, next: false },
  };
}

// Tải toàn bộ vật tư theo từng đợt, để tìm/lọc/thống kê không bị thiếu
export async function getAllWarehouseItems(): Promise<BaseResponseWithPagination<WarehouseItem>> {
  const limit = 500;
  const first = await getWarehouseItems({ limit, offset: 0 });
  const items = [...first.items];
  let meta = first.meta;
  while (meta.next) {
    const page = await getWarehouseItems({ limit, offset: items.length });
    if (page.items.length === 0) break;
    items.push(...page.items);
    meta = page.meta;
  }
  return { items, meta };
}

// Thư viện nhôm thanh / phụ kiện chọn được trên phiếu nhập (quyền warehouse_receipt:create)
export async function getReceiptCatalog(): Promise<ReceiptCatalog> {
  const response = await api.get('/api/v1/warehouse/receipt-catalog');
  return response.data;
}

export async function createWarehouseItem(
  payload: WarehouseItemCreatePayload
): Promise<WarehouseItem> {
  const response = await api.post('/api/v1/warehouse/items', payload);
  return response.data;
}

export async function batchCreateWarehouseItems(
  payload: import('@/types').WarehouseItemBatchCreatePayload
): Promise<import('@/types').WarehouseItemBatchResponse> {
  const response = await api.post('/api/v1/warehouse/items/batch', payload);
  return response.data;
}

export async function updateWarehouseItem(
  itemId: number,
  payload: Partial<WarehouseItemCreatePayload>
): Promise<WarehouseItem> {
  const response = await api.put(`/api/v1/warehouse/items/${itemId}`, payload);
  return response.data;
}

export async function deleteWarehouseItem(itemId: number): Promise<void> {
  await api.delete(`/api/v1/warehouse/items/${itemId}`);
}

// Cân kho: máy chủ tự lập phiếu nhập, xuất cho phần chênh lệch
export async function createStockCount(payload: StockCountCreatePayload): Promise<StockCountResponse> {
  const response = await api.post<StockCountResponse>('/api/v1/warehouse/stock-counts', payload);
  return response.data;
}

export async function getWarehouseItemHistory(
  itemId: number,
  params?: WarehouseItemHistoryParams
): Promise<WarehouseItemHistoryResponse> {
  const response = await api.get<WarehouseItemHistoryResponse>(`/api/v1/warehouse/items/${itemId}/history`, { params });
  return response.data;
}

export async function getWarehouseStockReport(
  params: WarehouseStockReportQueryParams
): Promise<WarehouseStockReportResponse> {
  const response = await api.get<WarehouseStockReportResponse>('/api/v1/warehouse/items/stock-report', { params });
  return response.data;
}

// Các phiếu nhập, xuất trong kỳ của một mặt hàng
export async function getWarehouseStockReportLines(
  itemId: number,
  params: WarehouseStockReportLinesParams
): Promise<WarehouseStockReportLinesResponse> {
  const response = await api.get<WarehouseStockReportLinesResponse>(`/api/v1/warehouse/items/${itemId}/stock-report-lines`, {
    params,
  });
  return response.data;
}

// Xuất báo cáo Nhập - Xuất - Tồn ra file Excel (.xlsx)
export async function exportWarehouseStockReport(params: WarehouseStockReportParams): Promise<void> {
  try {
    const response = await api.get<Blob>('/api/v1/warehouse/items/stock-report/export', { params, responseType: 'blob' });
    const fileName = getFilenameFromContentDisposition(
      response.headers['content-disposition'],
      `nhap_xuat_ton_${params.dateFrom}_${params.dateTo}.xlsx`,
    );
    await downloadOrShareBlob(response.data, fileName);
  } catch (error) {
    throw await parseBlobError(error);
  }
}

// =========================================================================
// 3. OFFCUTS (KHO NHÔM THỪA TÁI SỬ DỤNG)
// =========================================================================
export async function getWarehouseOffcuts(params?: {
  status?: string;
  min_length?: number;
  max_length?: number;
  limit?: number;
  offset?: number;
}): Promise<BaseResponseWithPagination<WarehouseOffcut>> {
  const response = await api.get('/api/v1/warehouse/offcuts', { params });
  return {
    items: response.data?.items || [],
    meta: response.data?.meta || { total: 0, offset: 0, limit: 10, next: false },
  };
}

export async function createWarehouseOffcut(
  payload: WarehouseOffcutCreatePayload
): Promise<WarehouseOffcut> {
  const response = await api.post('/api/v1/warehouse/offcuts', payload);
  return response.data;
}

// =========================================================================
// 4. RECEIPTS
// =========================================================================
export async function getWarehouseReceipts(params?: {
  receipt_type?: string;
  receipt_reason?: string;
  status?: string;
  project_id?: number;
  /** Tìm theo mã phiếu hoặc ghi chú */
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<BaseResponseWithPagination<WarehouseReceipt>> {
  const response = await api.get('/api/v1/warehouse/receipts', { params });
  return {
    items: response.data?.items || [],
    meta: response.data?.meta || { total: 0, offset: 0, limit: 10, next: false },
  };
}

export async function getWarehouseReceiptDetail(
  receiptId: number
): Promise<WarehouseReceipt> {
  const response = await api.get(`/api/v1/warehouse/receipts/${receiptId}`);
  return response.data;
}

export async function createWarehouseReceipt(
  payload: WarehouseReceiptCreatePayload
): Promise<WarehouseReceipt> {
  const response = await api.post('/api/v1/warehouse/receipts', payload);
  return response.data;
}

// Trả hàng theo phiếu nhập đã duyệt; máy chủ tự lấy nhà cung cấp, vật tư và đơn giá từ phiếu gốc
export async function createSupplierReturn(
  receiptId: number,
  payload: ReceiptReturnCreatePayload
): Promise<WarehouseReceipt> {
  const response = await api.post<WarehouseReceipt>(`/api/v1/warehouse/receipts/${receiptId}/supplier-returns`, payload);
  return response.data;
}

// Nhập lại kho theo phiếu xuất đã duyệt; máy chủ tự lấy vật tư và đơn giá từ phiếu gốc
export async function createIssueReturn(
  receiptId: number,
  payload: ReceiptReturnCreatePayload
): Promise<WarehouseReceipt> {
  const response = await api.post<WarehouseReceipt>(`/api/v1/warehouse/receipts/${receiptId}/issue-returns`, payload);
  return response.data;
}

export async function approveWarehouseReceipt(
  receiptId: number
): Promise<WarehouseReceipt> {
  const response = await api.put(`/api/v1/warehouse/receipts/${receiptId}/approve`, {});
  return response.data;
}

export async function applyReceiptProfilePrices(
  receiptId: number,
  body: ApplyProfilePricesPayload
): Promise<ApplyProfilePricesResult> {
  const response = await api.post<ApplyProfilePricesResult>(
    `/api/v1/warehouse/receipts/${receiptId}/apply-profile-prices`,
    body
  );
  return response.data;
}

export async function cancelWarehouseReceipt(
  receiptId: number,
  reason: string
): Promise<WarehouseReceipt> {
  const response = await api.put(`/api/v1/warehouse/receipts/${receiptId}/cancel`, { reason });
  return response.data;
}

// =========================================================================
// 5. SHORTAGE CHECK & AUTO EXPORT
// =========================================================================
export async function checkProjectMaterialShortage(
  projectId: number,
  productionOrderId?: number
): Promise<ShortageCheckResponse> {
  const response = await api.get(`/api/v1/warehouse/projects/${projectId}/check-shortage`, {
    params: { production_order_id: productionOrderId },
  });
  return response.data;
}

export async function autoExportWarehouseForOrder(
  projectId: number,
  productionOrderId: number,
  note?: string
): Promise<WarehouseReceipt> {
  const response = await api.post(`/api/v1/warehouse/projects/${projectId}/auto-export`, {
    production_order_id: productionOrderId,
    note,
  });
  return response.data;
}

export async function createReworkIssue(
  projectId: number,
  payload: {
    productionOrderId?: number;
    workerName?: string;
    issueReason: string;
    items: Array<{
      itemId?: number;
      itemCode: string;
      itemName: string;
      unit: string;
      quantity: number;
      unitPrice?: number;
      note?: string;
    }>;
    recoveredOffcuts?: Array<{
      profileBarId: number;
      colorId: number;
      lengthMm: number;
      location?: string;
      note?: string;
    }>;
  }
): Promise<WarehouseReceipt> {
  const response = await api.post(`/api/v1/warehouse/projects/${projectId}/rework-issue`, payload);
  return response.data;
}

// =========================================================================
// 6. GLASS ORDERS
// =========================================================================
// Danh sách đơn đặt kính toàn doanh nghiệp (không bắt buộc dự án); lọc phía server, phân trang theo meta
export async function getGlassOrders(
  params?: GlassOrderListParams
): Promise<BaseResponseWithPagination<GlassOrderListItem>> {
  const response = await api.get('/api/v1/glass-orders', { params });
  return {
    items: response.data?.items || [],
    meta: response.data?.meta || { total: 0, offset: 0, limit: 20, next: false },
  };
}

export async function getProjectGlassOrderDetail(
  projectId: number,
  orderId: number
): Promise<GlassOrder> {
  const response = await api.get(`/api/v1/projects/${projectId}/glass-orders/${orderId}`);
  return response.data;
}

export async function previewProjectGlassPanes(
  projectId: number,
  params?: { productionOrderId?: number; defaultUnitPrice?: number; floorId?: number; glassId?: number }
): Promise<GlassPanePreviewItem[]> {
  const response = await api.get(`/api/v1/projects/${projectId}/glass-orders/preview-panes`, {
    params: {
      production_order_id: params?.productionOrderId,
      default_unit_price: params?.defaultUnitPrice,
      floor_id: params?.floorId,
      glass_id: params?.glassId,
    },
  });
  return response.data || [];
}

export async function createProjectGlassOrder(
  projectId: number,
  payload: GlassOrderCreatePayload
): Promise<GlassOrder> {
  const response = await api.post(`/api/v1/projects/${projectId}/glass-orders`, payload);
  return response.data;
}

export async function generateProjectGlassOrder(
  projectId: number,
  payload: GlassOrderGeneratePayload
): Promise<GlassOrder> {
  const response = await api.post(`/api/v1/projects/${projectId}/glass-orders/generate`, {
    production_order_id: payload.productionOrderId,
    supplier_id: payload.supplierId,
    default_unit_price: payload.defaultUnitPrice,
    note: payload.note,
  });
  return response.data;
}

export async function sendGlassOrderToSupplier(
  projectId: number,
  orderId: number,
  payload: GlassOrderSendPayload
): Promise<GlassOrder> {
  const response = await api.put(`/api/v1/projects/${projectId}/glass-orders/${orderId}/send-to-supplier`, payload);
  return response.data;
}

export async function receiveGlassOrderDelivery(
  projectId: number,
  orderId: number,
  payload: GlassOrderReceivePayload
): Promise<GlassOrder> {
  const response = await api.put(`/api/v1/projects/${projectId}/glass-orders/${orderId}/receive`, payload);
  return response.data;
}

export async function updateGlassOrderPurchaseInfo(
  projectId: number,
  orderId: number,
  payload: GlassOrderPurchaseInfoPayload
): Promise<GlassOrder> {
  const response = await api.put(`/api/v1/projects/${projectId}/glass-orders/${orderId}/purchase-info`, payload);
  return response.data;
}
