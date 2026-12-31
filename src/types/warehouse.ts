import type { EvidenceMediaItem } from './cutting-plan';
import type { ProfilePricingMode } from './profile';

import { ArchConfig, FrameShape, GlassGrilleConfig } from '@/components/door-studio/studio-types';
import type { GlassPaneArchFields } from './door';

export type SupplierType = 'aluminum' | 'accessory' | 'glass' | 'consumable' | 'door_set';

export type WarehouseItemType = 'profile' | 'accessory' | 'consumable';

export type WarehouseUnit = 'bar' | 'set' | 'pcs' | 'meter' | 'box' | 'bottle' | 'jar';

/** Liên kết với danh mục vật tư; nhôm thanh không có (null) */
export type WarehouseCatalogState = 'linked' | 'removed' | 'unlinked';

export type ReceiptType = 'import' | 'export';

export type ReceiptReason =
  | 'purchase'
  | 'offcut_return'
  | 'production_issue'
  | 'rework_issue'
  | 'adjustment'
  | 'scrap'
  | 'supplier_return'
  | 'issue_return'
  | 'value_adjustment'
  | 'opening_balance';

export type ImportReceiptReason = 'purchase' | 'offcut_return' | 'adjustment' | 'issue_return';
export type ExportReceiptReason = 'production_issue' | 'rework_issue' | 'adjustment' | 'scrap' | 'supplier_return';

export type ReceiptStatus = 'draft' | 'approved' | 'cancelled';

export type ReturnStatus = 'none' | 'partial' | 'full';

export type ReturnBlockedReason = 'production_profile';

export type GlassOrderStatus =
  | 'draft'
  | 'ordered'
  | 'delivered'
  | 'assembled'
  | 'cancelled'
  | 'scrapped';

export type GlassPaneSource = 'door' | 'manual';

export type ManualReason = 'spare' | 'replacement' | 'extra' | 'other';

// Supplier
export interface WarehouseSupplier {
  id: number;
  code: string;
  name: string;
  supplierType: SupplierType;
  phone: string;
  contactName?: string | null;
  address?: string | null;
  taxCode?: string | null;
  bankAccount?: string | null;
  /** Số ngày được nợ (0..365); null là chưa khai */
  paymentTermDays: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface WarehouseSupplierCreatePayload {
  name: string;
  supplierType: SupplierType;
  phone: string;
  contactName?: string;
  address?: string;
  taxCode?: string;
  bankAccount?: string;
  paymentTermDays?: number | null;
  isActive?: boolean;
}

export interface SuppliedItemSummary {
  itemId?: number | null;
  itemCode: string;
  itemName: string;
  itemType: WarehouseItemType | string;
  unit: string;
  totalImportedQty: number;
  totalReturnedQty: number;
  lastUnitPrice: number;
  lastImportDate: string;
  currentStock: number;
  availableStock: number;
}

export interface SupplierGlassOrderSummary {
  id: number;
  code: string;
  projectId: number;
  projectName?: string | null;
  totalPanes: number;
  totalAmount: number;
  totalAreaM2: number;
  expectedDate?: string | null;
  status: GlassOrderStatus;
  createdAt: string;
}

export interface SupplierDetailAnalyticsResponse {
  supplier: WarehouseSupplier;
  suppliedItems: SuppliedItemSummary[];
  receipts: WarehouseReceipt[];
  glassOrders: SupplierGlassOrderSummary[];
}

// Warehouse Item
export interface WarehouseItem {
  id: number;
  itemCode: string;
  itemName: string;
  itemType: WarehouseItemType;
  unit: string;
  profileBarId?: number | null;
  colorId?: number | null;
  colorName: string | null;
  brandName: string | null;
  /** Id gốc của phụ kiện đang gắn; không dùng để tra trong kết quả tìm phụ kiện */
  accessoryId: number | null;
  categoryId: number | null;
  categoryName: string | null;
  specification: string | null;
  /** Hệ nhôm của thanh profile */
  seriesName: string | null;
  catalogCode: string | null;
  catalogName: string | null;
  catalogUnit: string | null;
  catalogState: WarehouseCatalogState | null;
  standardLengthMm: number;
  currentStock: number;
  reservedQty: number;
  availableStock: number;
  minStockLevel: number;
  costPrice: number;
  /** Giá của số tồn khai ban đầu */
  openingUnitCost: number | null;
  /** Đã có phiếu duyệt: không sửa tay giá tồn đầu và giá vốn */
  costPriceLocked: boolean;
  location?: string | null;
  isLowStock: boolean;
  /** Chưa nhập xuất bao giờ (ngoài khai tồn đầu); chỉ API danh sách tính */
  openingBalanceAllowed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseItemCreatePayload {
  itemCode: string;
  itemName: string;
  itemType: WarehouseItemType;
  unit: string;
  profileBarId?: number | null;
  colorId?: number | null;
  standardLengthMm?: number;
  currentStock?: number;
  minStockLevel?: number;
  costPrice?: number;
  openingUnitCost?: number | null;
  location?: string | null;
  /** Chỉ gửi khi người dùng chọn, đổi hoặc gỡ; không gửi = giữ (tự gắn theo mã khi tạo), null = gỡ */
  accessoryId?: number | null;
}

export type WarehouseItemBatchSkipReason = 'already_exists' | 'duplicate_in_payload';

export interface WarehouseItemBatchCreatePayload {
  items: WarehouseItemCreatePayload[];
}

export interface WarehouseItemBatchSkipped {
  itemCode: string;
  itemName: string;
  reason: WarehouseItemBatchSkipReason;
  existingItemId: number | null;
}

export interface WarehouseItemBatchResponse {
  created: WarehouseItem[];
  skipped: WarehouseItemBatchSkipped[];
  createdCount: number;
  skippedCount: number;
}

// Warehouse Offcut
export interface WarehouseOffcut {
  id: number;
  profileBarId: number;
  profileBarCode?: string | null;
  profileBarName?: string | null;
  colorId: number;
  colorCode?: string | null;
  colorName?: string | null;
  colorHex?: string | null;
  lengthMm: number;
  status: string;
  reservedByPlanId?: number | null;
  consumedAt?: string | null;
  sourceProjectId?: number | null;
  location?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface WarehouseOffcutCreatePayload {
  profileBarId: number;
  colorId: number;
  lengthMm: number;
  location?: string;
  note?: string;
  sourceProjectId?: number;
}

// Warehouse Receipt
/** Cách nhập đơn giá dòng phiếu: theo đơn vị (cây, cái...) hoặc theo kg nhôm */
export type ReceiptPriceInputMode = 'per_unit' | 'per_kg';

export interface SettledReturnSource {
  taxInvoiceId: number;
  invoiceSeries: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  returnableQuantity: number;
  unitPrice: number;
  vatUnitAmount: number;
}

export interface WarehouseReceiptItem {
  id: number;
  receiptId: number;
  itemId?: number | null;
  offcutId?: number | null;
  offcutLengthMm?: number | null;
  itemCode: string;
  itemName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  note?: string | null;
  inputPriceMode: ReceiptPriceInputMode;
  /** Đơn giá đã gõ khi nhập (đ/kg nếu inputPriceMode là per_kg) */
  inputUnitPrice: number | null;
  /** Dòng của phiếu gốc (chỉ có trên phiếu trả và phiếu nhập lại) */
  sourceLineId: number | null;
  /** Đã trả, tính từ phiếu trả đã duyệt */
  returnedQuantity: number;
  /** Đang nằm trong phiếu trả chờ duyệt */
  pendingReturnQuantity: number;
  returnableQuantity: number;
  /** Phiếu nhập gốc: phần còn trả được chưa gắn hóa đơn */
  unmatchedReturnableQuantity: number;
  /** Phiếu nhập gốc: phần còn trả được theo từng hóa đơn đã đối chiếu */
  settledReturnSources: SettledReturnSource[];
  /** Dòng phiếu trả: số hóa đơn gốc */
  originalInvoiceNumber: string | null;
  /** Dòng phiếu trả: thuế GTGT của hàng trả */
  returnVatAmount: number;
  /** Dòng của phiếu xuất không được nhập lại kho */
  returnBlockedReason: ReturnBlockedReason | null;
  /** Chỉ có trên phiếu nhập gốc trả hàng được */
  availableStock: number | null;
  /** Dòng nhập chưa có vật tư trong kho, vật tư được tạo khi duyệt phiếu */
  isNewItem: boolean;
  /** Tồn hệ thống lúc cân kho; null nếu không phải dòng cân kho */
  systemStock: number | null;
}

export interface WarehouseReceiptItemCreatePayload {
  itemId?: number;
  offcutId?: number;
  offcutLengthMm?: number;
  itemCode: string;
  itemName: string;
  itemType?: WarehouseItemType;
  profileBarId?: number;
  unit: string;
  colorId?: number;
  colorName?: string;
  quantity: number;
  unitPrice?: number;
  note?: string;
  /** per_kg chỉ dùng cho phiếu nhập, dòng thanh có kg/m và chiều dài cây; máy chủ tự tính lại đơn giá */
  inputPriceMode?: ReceiptPriceInputMode;
  inputUnitPrice?: number | null;
}

/** Thư viện cho phiếu nhập; brandKey / colorKey do máy chủ tính, giao diện chỉ so hai khóa này */
export interface ReceiptCatalogProfile {
  profileBarId: number;
  code: string;
  name: string;
  brandKey: number;
  brandName: string;
  barLengthMm: number;
  weightPerM: number;
  pricingMode: ProfilePricingMode | null;
  overrideUnitPrice: number | null;
}

export interface ReceiptCatalogColor {
  colorId: number;
  brandKey: number;
  colorKey: number;
  code: string;
  name: string;
  pricePerKg: number;
}

export interface ReceiptCatalogAccessory {
  accessoryId: number;
  code: string;
  name: string;
  unit: string;
  costPrice: number;
}

/** Nhôm đã có trong kho; colorKey null = vật tư không màu mang đúng mã thanh */
export interface ReceiptCatalogStocked {
  brandKey: number;
  profileCode: string;
  colorKey: number | null;
  itemId: number;
}

export interface ReceiptCatalog {
  profiles: ReceiptCatalogProfile[];
  colors: ReceiptCatalogColor[];
  accessories: ReceiptCatalogAccessory[];
  stocked: ReceiptCatalogStocked[];
}

/** Phiếu trả hàng / nhập lại lập từ một phiếu gốc, kể cả phiếu đã hủy */
export interface RelatedReceiptSummary {
  id: number;
  code: string;
  receiptReason: ReceiptReason;
  status: ReceiptStatus;
  totalAmount: number;
  createdAt: string;
  approvedAt: string | null;
}

export interface CatalogPriceUpdate {
  accessoryId: number;
  code: string;
  name: string;
  oldPrice: number;
  newPrice: number;
}

export interface WarehouseReceipt {
  /** Chỉ có ở response duyệt phiếu nhập: phụ kiện được cập nhật giá danh mục */
  catalogPriceUpdates?: CatalogPriceUpdate[];
  /** Chỉ có ở response duyệt phiếu nhập: màu hệ nhôm có giá nhập/kg cao hơn giá danh mục */
  profilePriceSuggestions?: ProfilePriceSuggestion[];
  _can?: Partial<Record<'approve' | 'cancel' | 'return', boolean>> | null;
  sourceReceiptId: number | null;
  sourceReceiptCode: string | null;
  /** null nếu không phải phiếu gốc hợp lệ (phiếu nhập mua hoặc phiếu xuất đã duyệt) */
  returnStatus: ReturnStatus | null;
  /** Chỉ có ở API chi tiết */
  relatedReceipts?: RelatedReceiptSummary[];
  id: number;
  code: string;
  receiptType: ReceiptType;
  receiptReason: ReceiptReason;
  projectId?: number | null;
  productionOrderId?: number | null;
  supplierId?: number | null;
  totalAmount: number;
  /** Tổng thuế GTGT của hàng trả, 0 nếu không có */
  returnVatAmount: number;
  /** Phiếu nhập: nhà cung cấp còn hóa đơn chưa đối chiếu xong */
  hasUnsettledInvoice: boolean;
  status: ReceiptStatus;
  createdById?: string | null;
  approvedById?: string | null;
  approvedAt?: string | null;
  /** YYYY-MM-DD, chỉ phiếu nhập */
  receivedDate: string | null;
  note?: string | null;
  totalItemsCount: number;
  createdAt: string;
  items?: WarehouseReceiptItem[];
  supplierName?: string | null;
  projectName?: string | null;
  customerName?: string | null;
  productionOrderCode?: string | null;
  /** Vật tư xuất chưa có giá vốn; chỉ có ở API chi tiết, duyệt và lập phiếu */
  zeroCostItemCodes?: string[];
  zeroCostWarnings?: string[];
}

export interface WarehouseReceiptCreatePayload {
  receiptType: ReceiptType;
  receiptReason: ReceiptReason;
  projectId?: number;
  productionOrderId?: number;
  supplierId?: number;
  /** Khách hàng / người nhận gõ tay trên phiếu xuất không gắn dự án */
  customerName?: string;
  note?: string;
  /** YYYY-MM-DD, chỉ phiếu nhập, không sau hôm nay */
  receivedDate?: string | null;
  approveImmediately?: boolean;
  items: WarehouseReceiptItemCreatePayload[];
}

/** Dùng chung cho trả hàng NCC và nhập lại kho từ phiếu xuất */
export interface ReceiptReturnCreatePayload {
  reason: string;
  /** taxInvoiceId chỉ dùng khi trả NCC theo hóa đơn; duy nhất theo cặp (sourceLineId, taxInvoiceId) */
  lines: Array<{ sourceLineId: number; taxInvoiceId?: number | null; quantity: number }>;
}

// Shortage Check
export interface ShortageItemDetail {
  itemId?: number | null;
  profileBarId?: number | null;
  itemCode: string;
  itemName: string;
  itemType: string;
  unit: string;
  colorId?: number | null;
  colorName?: string | null;
  estimatedPrice?: number;
  requiredQty: number;
  currentStock: number;
  reservedQty: number;
  availableQty: number;
  shortageQty: number;
  isConfigured?: boolean;
  usedOffcutsCount?: number;
  offcutsDetail?: Array<Record<string, any>> | null;
}

export interface ShortageCheckResponse {
  projectId: number;
  productionOrderId?: number | null;
  isFullyStocked: boolean;
  totalRequiredItems: number;
  totalShortageItems: number;
  unconfiguredCount?: number;
  shortages: ShortageItemDetail[];
}

// Glass Order
export interface GlassOrderItem extends GlassPaneArchFields {
  id: number;
  glassOrderId: number;
  positionId?: number | null;
  sourcePositionRevision?: number | null;
  paneSource: GlassPaneSource;
  manualReason?: ManualReason | null;
  paneLabel?: string | null;
  widthMm: number;
  heightMm: number;
  glassType: string;
  grindType?: string | null;
  unitPrice: number;
  status: string;
  areaM2: number;
  isRevisionStale: boolean;
  positionCode?: string | null;
  doorName?: string | null;
  frameShape?: FrameShape | null;
  archConfig?: ArchConfig | null;
  /** Chỉ đồng của ô kính trong bản vẽ cửa (suy ra lúc xem, không lưu vào đơn; đã bỏ trường giá). */
  grilleConfig: GlassGrilleConfig | null;
}

export interface GlassOrderPositionVisual {
  positionId: number;
  positionCode: string;
  doorName: string;
  floorName: string | null;
  width: number;
  height: number;
  colorName: string | null;
  aluminumColor: string | null;
  imagePath: string | null;
  systemConfig: Record<string, unknown> | null;
}

export interface GlassOrder {
  id: number;
  code: string;
  projectId: number;
  productionOrderId?: number | null;
  productionOrderCode?: string | null;
  supplierId?: number | null;
  status: GlassOrderStatus;
  totalPanes: number;
  totalAreaM2: number;
  totalAmount: number;
  expectedDate?: string | null;
  actualDeliveryDate?: string | null;
  deliveryEvidenceMedia?: Array<Record<string, any>> | null;
  note?: string | null;
  createdAt: string;
  /** Gợi ý theo đơn giá, không tự ghi vào tổng tiền */
  referenceAmount?: number | null;
  canEditPurchaseInfo?: boolean;
  items?: GlassOrderItem[];
  positions?: GlassOrderPositionVisual[];
  supplierName?: string | null;
  projectName?: string | null;
}

export interface GlassOrderSendPayload {
  /** null: giữ nguyên */
  supplierId: number | null;
  expectedDate: string | null;
}

export interface GlassOrderReceivePayload {
  actualDeliveryDate: string;
  deliveryEvidenceMedia?: EvidenceMediaItem[];
  note?: string;
  /** null: giữ nguyên */
  supplierId: number | null;
  /** Tổng chưa thuế cả đơn; null: giữ nguyên */
  totalAmount: number | null;
}

export interface GlassOrderPurchaseInfoPayload {
  supplierId: number | null;
  totalAmount: number;
}

// Dòng của danh sách đơn đặt kính xuyên dự án (GET /api/v1/glass-orders)
export interface GlassOrderListItem extends GlassOrder {
  projectCode?: string | null;
}

export interface GlassOrderListParams {
  search?: string;
  projectId?: number;
  productionOrderId?: number;
  supplierId?: number;
  status?: GlassOrderStatus;
  offset?: number;
  limit?: number;
}

export interface GlassOrderGeneratePayload {
  productionOrderId?: number;
  supplierId?: number;
  defaultUnitPrice?: number;
  note?: string;
}

export interface GlassPanePreviewItem extends GlassPaneArchFields {
  positionId?: number | null;
  sourcePositionRevision?: number;
  paneLabel?: string | null;
  widthMm: number;
  heightMm: number;
  glassType: string;
  grindType?: string | null;
  areaM2: number;
  unitPrice: number;
  positionCode?: string | null;
  doorName?: string | null;
  isMeasured?: boolean;
  paneSource?: GlassPaneSource;
  manualReason?: ManualReason | null;
  frameShape?: FrameShape | null;
  archConfig?: ArchConfig | null;
}

export interface GlassOrderItemCreatePayload {
  positionId?: number | null;
  sourcePositionRevision?: number | null;
  manualReason?: ManualReason | null;
  paneLabel?: string | null;
  widthMm: number;
  heightMm: number;
  glassType: string;
  grindType?: string | null;
  unitPrice: number;
}

export interface GlassOrderCreatePayload {
  productionOrderId?: number | null;
  supplierId?: number | null;
  expectedDate?: string | null;
  note?: string | null;
  items: GlassOrderItemCreatePayload[];
}

// Lịch sử nhập / xuất theo vật tư
export interface WarehouseItemHistoryRow {
  receiptId: number;
  receiptCode: string;
  receiptType: ReceiptType;
  receiptReason: ReceiptReason;
  status: ReceiptStatus;
  /** Ngày duyệt; phiếu chờ duyệt là ngày lập */
  occurredAt: string;
  /** Có dấu: dương là nhập, âm là xuất */
  quantity: number;
  /** Chỉ có giá trị với dòng điều chỉnh giá trị theo hóa đơn */
  adjustmentAmount?: number | null;
  /** null với phiếu chờ duyệt */
  balanceAfter: number | null;
  /** Số thanh nhôm thừa dùng, không đổi tồn */
  offcutCount: number;
  projectName?: string | null;
  productionOrderCode?: string | null;
  supplierName?: string | null;
  note?: string | null;
  createdByName?: string | null;
  approvedByName?: string | null;
  /** Tồn hệ thống lúc cân kho; null nếu không phải dòng cân kho */
  systemStock: number | null;
  /** Ghi chú riêng của dòng cân kho */
  lineNote: string | null;
}

export interface WarehouseItemHistorySummary {
  /** Khai báo ban đầu và các thay đổi ngoài phiếu */
  openingStock: number;
  openingAt: string;
  currentStock: number;
  totalIn: number;
  /** Số dương */
  totalOut: number;
}

export interface WarehouseItemHistoryResponse {
  meta: { next: boolean; total: number; offset: number; limit: number };
  items: WarehouseItemHistoryRow[];
  pending: WarehouseItemHistoryRow[];
  summary: WarehouseItemHistorySummary;
}

export interface WarehouseItemHistoryParams {
  limit?: number;
  offset?: number;
  receiptType?: ReceiptType;
  dateFrom?: string;
  dateTo?: string;
}

export interface WarehouseStockReportParams {
  dateFrom: string;
  dateTo: string;
  itemType?: WarehouseItemType;
  /** Mã hoặc tên hàng */
  search?: string;
  brandId?: number;
  /** Mặt hàng từng nhập từ nhà cung cấp này */
  supplierId?: number;
  /** Nhóm phụ kiện */
  categoryId?: number;
}

export interface WarehouseStockReportQueryParams extends WarehouseStockReportParams {
  limit?: number;
  offset?: number;
}

/** 8 số liệu Nhập - Xuất - Tồn; tiền là VND nguyên */
export interface WarehouseStockReportFigures {
  openingQty: number;
  openingValue: number;
  inQty: number;
  inValue: number;
  outQty: number;
  outValue: number;
  closingQty: number;
  closingValue: number;
}

export interface WarehouseStockReportRow extends WarehouseStockReportFigures {
  itemId: number;
  itemCode: string;
  itemName: string;
  itemType: WarehouseItemType;
  unit: string;
  categoryId: number | null;
  categoryName: string | null;
  brandName: string | null;
  /** Đơn giá bình quân tại cuối kỳ */
  avgPrice: number;
}

export interface WarehouseStockReportResponse {
  meta: { next: boolean; total: number; offset: number; limit: number };
  /** Tổng của toàn bộ vật tư khớp bộ lọc, không chỉ trang đang xem */
  summary: WarehouseStockReportFigures;
  items: WarehouseStockReportRow[];
}

export interface WarehouseStockReportLinesParams {
  dateFrom: string;
  dateTo: string;
  limit?: number;
  offset?: number;
}

/** Một phiếu trong kỳ của một mặt hàng */
export interface WarehouseStockReportLine extends WarehouseStockReportFigures {
  receiptId: number;
  receiptCode: string;
  receiptType: ReceiptType;
  occurredAt: string;
}

export interface WarehouseStockReportLinesResponse {
  meta: { next: boolean; total: number; offset: number; limit: number };
  items: WarehouseStockReportLine[];
}

export interface ProfilePriceSuggestionLine {
  profileCode: string;
  qty: number;
  unitPrice: number;
  pricePerKg: number;
}

export interface ProfilePriceSuggestion {
  brandColorId: number;
  brandId: number;
  brandName: string;
  colorCode: string;
  colorName: string;
  oldPricePerKg: number;
  suggestedPricePerKg: number;
  /** null khi giá cũ bằng 0 */
  diffPercent: number | null;
  totalKg: number;
  impact: { profileBarCount: number; draftQuotationCount: number | null };
  lines: ProfilePriceSuggestionLine[];
}

export interface ApplyProfilePricesPayload {
  items: { brandColorId: number; oldPricePerKg: number; newPricePerKg: number }[];
}

export interface ApplyProfilePricesResult {
  items: {
    brandColorId: number;
    ownBrandColorId: number;
    oldPricePerKg: number;
    suggestedPricePerKg: number;
    newPricePerKg: number;
    applied: boolean;
  }[];
}

// Cân kho (POST /api/v1/warehouse/stock-counts)
/** opening_balance: mặt hàng chưa nhập xuất, không gửi kế toán; adjustment: vào hàng chờ kế toán */
export type StockCountReceiptReason = Extract<ReceiptReason, 'opening_balance' | 'adjustment'>;

export interface StockCountLinePayload {
  itemId: number;
  /** Tồn hệ thống lúc người dùng đếm; máy chủ từ chối nếu tồn đã đổi */
  expectedStock: number;
  countedStock: number;
  /** VND nguyên; null để máy chủ tự dùng giá vốn */
  unitPrice: number | null;
  note: string | null;
}

export interface StockCountCreatePayload {
  reason: string;
  lines: StockCountLinePayload[];
}

export interface StockCountReceiptSummary {
  id: number;
  code: string;
  receiptType: ReceiptType;
  receiptReason: StockCountReceiptReason;
  status: ReceiptStatus;
  totalAmount: number;
}

export type StockCountWarningCode = 'BELOW_RESERVED' | 'ZERO_COST' | 'PENDING_RECEIPT';

export interface StockCountWarning {
  itemId: number;
  itemCode: string;
  code: StockCountWarningCode;
  message: string;
}

export interface StockCountResponse {
  /** false: phiếu đang chờ duyệt, tồn chưa đổi */
  applied: boolean;
  changedCount: number;
  receipts: StockCountReceiptSummary[];
  warnings: StockCountWarning[];
}
