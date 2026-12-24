import type { ProfilePricingMode } from './profile';
// Module 003: Step 2 Live Pricing Engine & Quotation
import type { CompanyInfo } from './organization-profile';
import type { DoorFulfillmentType, PositionCostStatus } from './supplier-door';

/**
 * Vòng duyệt báo giá: draft -> pending_approval (chờ admin) -> approved.
 * sent / accepted / rejected chỉ còn ở dữ liệu cũ (không còn bước gửi/ký khách).
 * superseded: đã có phiên bản mới; not_chosen: dữ liệu cũ.
 */
export type QuotationStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'superseded'
  | 'not_chosen';

/** Phạm vi cấu thành giá: cả công trình một cấu hình, hoặc mỗi hãng nhôm một cấu hình */
export type QuotationPriceScope = 'whole_project' | 'by_brand';

/** Khóa hãng trong brandConfigs/brandSummaries: '<brandId>' hoặc 'none' (cửa chưa gán hãng / nhà cung cấp) */
export type BrandKey = string;

/** Phần cấu hình giá được nhập riêng cho từng hãng nhôm */
export interface BrandPricingConfig {
  laborCalcUnit?: 'vnd_per_m2' | 'vnd_per_kg';
  laborProductionRate?: number;
  laborInstallRate?: number;
  laborCleanRate?: number;
  otherCost?: number;
  otherSellingPrice?: number;
  managementRatePercent?: number;
  pricingMode?: 'markup' | 'margin';
  markupPercent?: number;
  marginPercent?: number;
  discountPercent?: number;
  vatPercent?: number;
  usePriceRules?: boolean;
  accessoryPriceThreshold?: number;
  accessoryMultiplierBelow?: number;
  accessoryMultiplierAbove?: number;
  supplierMultiplier?: number;
}

/** Kết quả tính của một hãng; các trường giá vốn bị BE lược khi thiếu quyền xem đủ */
export interface BrandPricingSummary {
  brandKey: BrandKey;
  brandId: number | null;
  brandName: string;
  positionCount: number;
  totalAreaM2: number;
  totalAluminumKg: number;
  materialCost?: number;
  laborCost?: number;
  aluminumWasteCost?: number;
  otherCost?: number;
  workshopPrice?: number;
  totalProfit?: number;
  effectiveMarginPercent?: number;
  otherSellingPrice: number;
  subtotalSellingPrice: number;
  discountAmount: number;
  totalAmountBeforeVat: number;
  vatAmount: number;
  totalAmount: number;
  warningFlags: string[];
  isLoss: boolean;
}

export interface ProjectQuotationPreviewRequest {
  priceScope?: QuotationPriceScope;
  /** Cấu hình từng hãng (chỉ khi priceScope = by_brand); thiếu khóa hãng thì BE dùng trường cấp trên */
  brandConfigs?: Record<BrandKey, BrandPricingConfig> | null;
  scopeType?: 'all' | 'by_floor';
  floorIds?: number[];
  laborCalcUnit?: 'vnd_per_m2' | 'vnd_per_kg';
  laborProductionRate?: number;
  laborInstallRate?: number;
  laborCleanRate?: number;
  otherCost?: number;
  otherSellingPrice?: number;
  managementRatePercent?: number;
  pricingMode?: 'markup' | 'margin';
  markupPercent?: number;
  marginPercent?: number;
  discountPercent?: number;
  vatPercent?: number;
  accessoryMode?: 'combined' | 'separated';
  /** Bật giá riêng cho phụ kiện và cửa nhà cung cấp (mặc định tắt) */
  usePriceRules?: boolean;
  /** Mốc giá nhập phụ kiện của một bộ cửa (đồng) */
  accessoryPriceThreshold?: number;
  accessoryMultiplierBelow?: number;
  accessoryMultiplierAbove?: number;
  supplierMultiplier?: number;
  customSellingPrices?: Record<number, number>;
  customAccessoryPrices?: Record<number, number>;
}

export interface QuotationExtraGlassDetailSnapshot {
  glassId: number | null;
  glassCode: string | null;
  glassName: string;
  paneCount: number;
  areaM2: number;
  /** Các trường giá vốn bị BE lược khi người dùng thiếu quyền xem đủ */
  costUnitPrice?: number;
  rawCost?: number;
  costPrice?: number;
  suggestedPrice: number;
  sellingPrice: number;
  unitPrice: number;
}

export interface QuotationAccessoryDetailSnapshot {
  accessoryId: number | null;
  comboId: number | null;
  comboName: string | null;
  code: string | null;
  name: string;
  category: string | null;
  brandName: string | null;
  unit: string;
  quantity: number;
  unitPrice?: number;
  totalPrice?: number;
  note: string | null;
}

export interface QuotationMissingColorPriceDoor {
  positionId: number;
  doorCode: string;
  doorName: string;
  brandName: string | null;
  colorName: string | null;
}

/** Bộ cửa tự sản xuất dùng màu chưa cấu hình giá/kg (giá nhôm đang tính 0đ) */
export interface QuotationMissingColorPriceSummary {
  missingColorPriceDoorsCount: number;
  missingColorPriceDoors: QuotationMissingColorPriceDoor[];
}

export interface QuotationDoorItemSnapshot {
  positionId: number;
  positionCode: string;
  positionName?: string | null;
  doorName: string;
  doorType?: string;
  floorId: number;
  floorName: string;
  /** Hãng nhôm */
  brandId?: number | null;
  /** Hệ nhôm */
  doorSeriesId?: number | null;
  width: number;
  height: number;
  areaM2: number;
  aluminumKg: number;
  hasMissingColorPrice: boolean;
  /** Nhóm giá vốn: BE lược bỏ khi người dùng thiếu quyền xem đủ (create/update) */
  aluminumCost?: number;
  materialCost?: number;
  laborCost?: number;
  aluminumWasteCost?: number;
  costPrice?: number;
  suggestedPrice: number;
  sellingPrice: number;
  isManuallyEdited: boolean;
  isBelowCost: boolean;
  accessoryMode: 'combined' | 'separated';
  accessoryCost?: number;
  accessorySuggestedPrice: number;
  accessorySellingPrice: number;
  doorOnlyCostPrice?: number;
  doorOnlySuggestedPrice: number;
  doorOnlySellingPrice: number;
  extraGlassCost?: number;
  extraGlassSuggestedPrice?: number;
  extraGlassSellingPrice?: number;
  extraGlassesDetail?: QuotationExtraGlassDetailSnapshot[];
  accessoriesDetail?: QuotationAccessoryDetailSnapshot[];
  fulfillmentType: DoorFulfillmentType;
  supplierId: number | null;
  supplierName: string | null;
  supplierDoorId: number | null;
  costStatus: PositionCostStatus;
  supplierCostPrice?: number;
  isInstallationIncluded: boolean;
}

export interface ProjectQuotationPreviewResponse extends QuotationMissingColorPriceSummary {
  items: QuotationDoorItemSnapshot[];
  totalPositions: number;
  totalAreaM2: number;
  totalAluminumKg: number;
  materialCost?: number;
  laborCost?: number;
  aluminumWasteCost?: number;
  otherCost?: number;
  otherSellingPrice: number;
  workshopPrice?: number;
  subtotalSellingPrice: number;
  discountAmount: number;
  totalAmountBeforeVat: number;
  totalProfit?: number;
  effectiveMarginPercent?: number;
  vatAmount: number;
  totalAmount: number;
  warningFlags: string[];
  isLoss: boolean;
  priceScope?: QuotationPriceScope;
  /** Cấu hình từng hãng BE đã dùng để tính (đủ mọi hãng có cửa); null/vắng khi whole_project hoặc thiếu quyền */
  brandConfigs?: Record<BrandKey, BrandPricingConfig> | null;
  /** Luôn là mảng; rỗng khi whole_project */
  brandSummaries: BrandPricingSummary[];
  /** Vượt số lần lưu của gói: BE bỏ hẳn giá vốn trong items */
  isDetailLocked: boolean;
}

/** Trạng thái khóa 2 trang chi tiết theo số lần lưu báo giá */
export interface ProjectQuotationSaveLock {
  isDetailLocked: boolean;
  saveCount: number;
  /** null = không giới hạn */
  saveLimit: number | null;
}

export interface ProjectQuotationCreatePayload extends ProjectQuotationPreviewRequest {
  projectId: number;
  name: string;
  note?: string;
  kind?: 'main' | 'change_order';
}

export type ProjectQuotationUpdatePayload = Partial<ProjectQuotationPreviewRequest> & {
  name?: string;
  note?: string;
};

export interface ProjectQuotationSyncPayload {
  note?: string;
  customSellingPrices?: Record<number, number>;
  customAccessoryPrices?: Record<number, number>;
}

export interface QuotationDiffSummary {
  addedCount: number;
  modifiedCount: number;
  removedCount: number;
  unchangedCount: number;
  addedPositionIds: number[];
  removedPositionIds: number[];
  modifiedPositionIds: number[];
}

export interface ProjectQuotationQueryParams {
  projectId?: number;
  status?: QuotationStatus;
  kind?: 'main' | 'change_order';
  isSelected?: boolean;
  code?: string;
  offset?: number;
  limit?: number;
}

export interface ProjectQuotationItem {
  id: number;
  projectId: number;
  code: string;
  name: string;
  version: number;
  status: QuotationStatus;
  kind: 'main' | 'change_order';
  isSelected: boolean;
  isLocked: boolean;
  submittedAt?: string | null;
  approvedAt?: string | null;
  /** Ghi chú duyệt / lý do admin trả lại */
  reviewNote?: string | null;
  /** Backend báo sẵn thao tác nào làm được (README 6.4); UI chỉ đọc, không tự suy luận */
  _can?: Partial<Record<'update' | 'submit' | 'approve' | 'reject', boolean>> | null;
  customerDecidedAt?: string | null;
  /** Ghi chú khách (dữ liệu cũ) */
  customerNote?: string | null;
  priceScope: QuotationPriceScope;
  /** null khi whole_project; BE bỏ hẳn khóa khi thiếu quyền xem giá vốn */
  brandConfigs?: Record<BrandKey, BrandPricingConfig> | null;
  /** Luôn là mảng; rỗng khi whole_project */
  brandSummaries: BrandPricingSummary[];
  scopeType: 'all' | 'by_floor';
  laborCalcUnit: 'vnd_per_m2' | 'vnd_per_kg';
  laborProductionRate: number;
  laborInstallRate: number;
  laborCleanRate: number;
  materialCost?: number;
  laborCost?: number;
  aluminumWasteCost?: number;
  otherCost?: number;
  otherSellingPrice: number;
  managementRatePercent: number;
  pricingMode: 'markup' | 'margin';
  markupPercent?: number;
  marginPercent?: number;
  accessoryMode: 'combined' | 'separated';
  usePriceRules: boolean;
  accessoryPriceThreshold: number;
  accessoryMultiplierBelow: number;
  accessoryMultiplierAbove: number;
  supplierMultiplier: number;
  workshopPrice?: number;
  subtotalSellingPrice: number;
  discountAmount: number;
  discountPercent: number;
  totalAmountBeforeVat: number;
  vatAmount: number;
  vatPercent: number;
  totalAmount: number;
  totalProfit?: number;
  effectiveMarginPercent?: number;
  snapshotItems: QuotationDoorItemSnapshot[];
  floorIds: number[];
  /** Vượt số lần lưu của gói: BE bỏ hẳn giá vốn trong snapshotItems */
  isDetailLocked: boolean;
  isOutdated: boolean;
  outdatedReason?: string | null;
  diffSummary?: QuotationDiffSummary | null;
  createdAt: string;
  updatedAt: string;
  note?: string | null;
}

export interface ProjectQuotationDetail extends ProjectQuotationItem, QuotationMissingColorPriceSummary {
  quotationFloors: unknown[];
}

// Bảng báo giá theo tầng (xem trước / in / xuất Excel)
export type QuotationAccessoryMode = 'combined' | 'separated';
export type QuotationSheetRowType = 'door' | 'glass' | 'accessory' | 'extra';
export type QuotationSheetUnit = 'm2' | 'set';

export interface QuotationSheetRow {
  rowType: QuotationSheetRowType;
  orderNumber?: number | null;
  positionCode: string;
  description: string;
  unit: QuotationSheetUnit;
  width?: number | null;
  height?: number | null;
  quantity: number;
  areaM2?: number | null;
  unitPrice: number;
  amount: number;
  imagePath?: string | null;
  systemConfig?: Record<string, unknown> | null;
}

export interface QuotationSheetFloor {
  floorId: number;
  floorName: string;
  rows: QuotationSheetRow[];
  totalQuantity: number;
  totalAreaM2: number;
  totalAmount: number;
}

/** Một khối hãng trong bản báo giá khi priceScope = by_brand */
export interface QuotationSheetBrandGroup {
  brandKey: BrandKey;
  brandId: number | null;
  brandName: string;
  floors: QuotationSheetFloor[];
  extraRows: QuotationSheetRow[];
  totalQuantity: number;
  totalAreaM2: number;
  subtotalAmount: number;
  discountPercent: number;
  discountAmount: number;
  payableAmount: number;
}

export interface QuotationSheet {
  quotationId: number;
  quotationCode: string;
  quotationNote?: string | null;
  accessoryMode: QuotationAccessoryMode;
  priceScope: QuotationPriceScope;
  isOutdated: boolean;
  sheetDate: string;
  customerName: string;
  customerPhone: string;
  siteAddress: string;
  contractCode?: string | null;
  advanceDate?: string | null;
  /** Rỗng khi by_brand: dùng brandGroups */
  floors: QuotationSheetFloor[];
  extraRows: QuotationSheetRow[];
  /** Luôn là mảng; rỗng khi whole_project */
  brandGroups: QuotationSheetBrandGroup[];
  totalQuantity: number;
  totalAreaM2: number;
  subtotalAmount: number;
  discountPercent: number;
  discountAmount: number;
  payableAmount: number;
  payableInWords: string;
  /** Số cửa CAD chưa có ảnh xem trước trong Excel (BE cũ chưa trả thì undefined) */
  missingPreviewCount?: number;
  seller: CompanyInfo;
}

// ---------- Duyệt báo giá ----------
/** Một dòng trong màn hình admin theo dõi toàn bộ báo giá */
export interface QuotationOverviewItem {
  id: number;
  code: string;
  name: string;
  version: number;
  status: QuotationStatus;
  totalAmount: number;
  effectiveMarginPercent?: number;
  discountPercent: number;
  projectId: number;
  projectCode: string;
  projectName: string;
  customerName?: string | null;
  submittedAt?: string | null;
  submittedByName?: string | null;
  approvedAt?: string | null;
  approvedByName?: string | null;
  customerDecidedAt?: string | null;
  reviewNote?: string | null;
  /** Backend báo sẵn thao tác nào làm được (README 6.4); UI chỉ đọc, không tự suy luận */
  _can?: Partial<Record<'update' | 'submit' | 'approve' | 'reject', boolean>> | null;
  customerNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationOverviewParams {
  status?: QuotationStatus;
  projectId?: number;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface QuotationOverview {
  items: QuotationOverviewItem[];
  total: number;
  /** Số báo giá đang xử lý theo trạng thái */
  statusCounts: Partial<Record<QuotationStatus, number>>;
}

// ---------- Phân tích cấu thành giá sản xuất & Thống kê vật tư (BOM) ----------
export type QuotationBomUnit =
  | 'meter'
  | 'pcs'
  | 'unit'
  | 'pair'
  | 'set'
  | 'roll'
  | 'box'
  | 'bag'
  | 'bottle'
  | 'tube'
  | 'sheet'
  | 'sqm'
  | 'kg'
  | 'bar';

export type QuotationAuxiliaryItemType = 'gasket' | 'accessory' | 'auxiliary';
export type QuotationLaborRowCode = 'production' | 'install' | 'clean';
export type QuotationMaterialRowCode = 'profile' | 'glass' | 'gasket' | 'accessory' | 'outsourced_door';

export interface QuotationMaterialCostRow {
  code: QuotationMaterialRowCode;
  amount: number;
  ratioPercent: number;
  unitCostPerM2: number;
}

export interface QuotationLaborCostRow {
  code: QuotationLaborRowCode;
  quantity: number;
  unit: 'kg' | 'sqm';
  unitPrice: number;
  amount: number;
}

export interface QuotationProductionCostBreakdown {
  totalAreaM2: number;
  totalAluminumKg: number;
  materialRows: QuotationMaterialCostRow[];
  totalMaterialCost: number;
  materialRatioPercent: number;
  materialCostPerM2: number;
  laborRows: QuotationLaborCostRow[];
  totalLaborCost: number;
  laborRatioPercent: number;
  laborCostPerM2: number;
  totalBaseCost: number;
  totalBaseCostPerM2: number;
}

export interface QuotationProfileStatItem {
  profileCode: string;
  colorId: number | null;
  colorName: string;
  colorHex: string;
  profileName: string;
  barType: string;
  lengthM: number;
  weightPerM: number;
  quantity: number;
  weightKg: number;
  pricingMode: ProfilePricingMode;
  /** Chiều dài một cây (m) */
  barLengthM: number;
  /** Theo đơn vị của `pricingMode`: đ/kg | đ/cây | đ/m */
  unitPrice: number;
  totalPrice: number;
  /** Giá chuẩn danh mục, cùng đơn vị với `unitPrice` */
  catalogUnitPrice: number;
  warehouseItemId: number | null;
  /** Giá vốn kho bình quân; null: kho chưa có giá vốn */
  warehouseAvgCostPerBar: number | null;
  warehouseAvgCostPerKg: number | null;
  /** % giá vốn kho so với giá danh mục; dương = kho cao hơn */
  costVariancePct: number | null;
  hasCostWarning: boolean;
}

export interface QuotationGlassStatItem {
  glassName: string;
  widthMm: number;
  heightMm: number;
  quantity: number;
  areaM2: number;
  unitPrice: number;
  totalPrice: number;
}

export interface QuotationAuxiliaryStatItem {
  itemType: QuotationAuxiliaryItemType;
  code: string;
  name: string;
  unit: QuotationBomUnit;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

/** Kết quả tối ưu cắt theo (mã profile, màu, dài cây): số cây nguyên cần mua */
export interface QuotationProfileCuttingItem {
  profileCode: string;
  colorId: number | null;
  barLengthM: number;
  wholeBars: number;
  pieceCount: number;
  wastePercent: number;
  /** Có đoạn dài hơn cây nguyên */
  hasOversized: boolean;
}

export interface QuotationMaterialBreakdown {
  costBreakdown: QuotationProductionCostBreakdown;
  profiles: QuotationProfileStatItem[];
  cuttingSummary: QuotationProfileCuttingItem[];
  totalProfileWeightKg: number;
  totalProfileCost: number;
  glasses: QuotationGlassStatItem[];
  totalGlassQuantity: number;
  totalGlassAreaM2: number;
  totalGlassCost: number;
  auxiliaries: QuotationAuxiliaryStatItem[];
  totalAuxiliaryCost: number;
}

export interface QuotationPositionMaterialAnalysis {
  positionId: number;
  positionCode: string;
  positionName: string | null;
  doorName: string;
  floorId: number;
  floorName: string;
  width: number;
  height: number;
  breakdown: QuotationMaterialBreakdown;
}

export interface QuotationMaterialByBrand {
  brandKey: BrandKey;
  brandName: string;
  overall: QuotationMaterialBreakdown;
}

export interface QuotationMaterialAnalysisResponse extends QuotationMissingColorPriceSummary {
  quotationId: number;
  quotationCode: string;
  accessoryMode: 'combined' | 'separated';
  laborCalcUnit: 'vnd_per_m2' | 'vnd_per_kg';
  totalPositions: number;
  /** Số mã profile/màu có giá vốn kho lệch cao hơn giá danh mục */
  costVarianceAlertsCount: number;
  overall: QuotationMaterialBreakdown;
  /** Thống kê theo hãng; rỗng khi whole_project */
  byBrands: QuotationMaterialByBrand[];
  byPositions: QuotationPositionMaterialAnalysis[];
}
