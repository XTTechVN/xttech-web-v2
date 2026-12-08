import type { ProjectDoorPosition } from './project';

// Khớp 1:1 với `app/schemas/project/door/supplier_price.py` (camelCase, tiền là số nguyên VNĐ, kích thước là mm)

export type SupplierPriceStatus = 'draft' | 'active' | 'archived';
export type PriceItemKind = 'base' | 'surcharge';
export type PriceUnit = 'set' | 'leaf' | 'stick' | 'strip' | 'pcs';
export type PriceAxis = 'door_width' | 'door_height' | 'line_perimeter';
export type SupplierProductType =
  | 'single'
  | 'double'
  | 'mother_child'
  | 'folding'
  | 'sliding_1'
  | 'sliding_2_in_opening'
  | 'sliding_2_wall'
  | 'sliding_window'
  | 'sliding_frame'
  | 'door_frame'
  | 'door_leaf'
  | 'other';
export type PriceItemCategory =
  | 'frame'
  | 'leaf_layout'
  | 'finish'
  | 'arch'
  | 'glass_pane'
  | 'louver'
  | 'groove'
  | 'strip'
  | 'trim'
  | 'fix_panel'
  | 'fix_extra'
  | 'size_fee'
  | 'hardware'
  | 'cutout'
  | 'other';
export type PriceWarningSeverity = 'info' | 'warning';
export type PriceWarningCode =
  | 'SIZE_EXCEEDS_LIMIT'
  | 'TIER_OUT_OF_RANGE'
  | 'TIER_MISSING'
  | 'QUOTE_REQUIRED'
  | 'ITEM_LIMIT_EXCEEDED'
  | 'REQUIRED_ADDON_MISSING'
  | 'OVERSIZE_FEE_ADDED'
  | 'NO_BASE_PRODUCT'
  | 'PRICE_LIST_OUTSIDE_EFFECTIVE_DATE'
  | 'ITEM_NOT_FOUND_IN_NEW_LIST'
  | 'RECALC_FAILED';
export type ValidationSeverity = 'error' | 'warning';

// ---------- Nội dung bảng giá ----------
export interface SupplierPriceVariant {
  key: string;
  label: string;
}

export interface SupplierPriceAppliesTo {
  codePrefixes: string[];
}

/** price null = báo giá riêng; 0 là giá hợp lệ. xMax/yMax null = "trở lên" */
export interface SupplierPriceTier {
  variantKey: string | null;
  xMax: number | null;
  yMax: number | null;
  price: number | null;
}

export interface SupplierPriceItemMeta {
  code: string;
  kind: PriceItemKind;
  name: string;
  category: PriceItemCategory | null;
  productType: SupplierProductType | null;
  unit: PriceUnit;
  xAxis: PriceAxis | null;
  yAxis: PriceAxis | null;
  variantLabel: string | null;
  variants: SupplierPriceVariant[];
  limitMinWidthMm: number | null;
  limitMaxWidthMm: number | null;
  limitMaxHeightMm: number | null;
  oversizeItemCode: string | null;
  requiredAddonCodes: string[];
  appliesTo: SupplierPriceAppliesTo;
  note: string | null;
  sortOrder: number;
}

export interface SupplierPriceItem extends SupplierPriceItemMeta {
  tiers: SupplierPriceTier[];
}

// ---------- Bảng giá ----------
export interface SupplierPriceSupplierBrief {
  id: number;
  code: string;
  name: string;
}

export interface SupplierPriceListCan {
  update?: boolean;
  delete?: boolean;
  import?: boolean;
  activate?: boolean;
  export?: boolean;
}

export interface SupplierPriceListBrief {
  id: number;
  supplierId: number;
  supplier: SupplierPriceSupplierBrief | null;
  code: string;
  name: string;
  version: number;
  status: SupplierPriceStatus;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  includesVat: boolean;
  includesShipping: boolean;
  includesInstallation: boolean;
  itemCount: number;
  revision: number;
  activatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _can?: SupplierPriceListCan;
}

export interface SupplierPriceListDetail extends SupplierPriceListBrief {
  leadTimeNote: string | null;
  paymentTerms: string | null;
  warrantyNote: string | null;
  note: string | null;
  sourceFileName: string | null;
  items: SupplierPriceItem[];
}

export interface SupplierPriceListHeader {
  code: string;
  name: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  includesVat: boolean;
  includesShipping: boolean;
  includesInstallation: boolean;
  leadTimeNote: string | null;
  paymentTerms: string | null;
  warrantyNote: string | null;
  note: string | null;
}

export interface SupplierPriceListCreatePayload extends SupplierPriceListHeader {
  supplierId: number;
}

export interface SupplierPriceListUpdatePayload extends Partial<SupplierPriceListHeader> {
  revision: number;
}

export interface SupplierPriceContentPayload {
  revision: number;
  items: SupplierPriceItem[];
}

export interface SupplierPriceListQueryParams {
  supplierId?: number;
  status?: SupplierPriceStatus;
  search?: string;
  offset?: number;
  limit?: number;
}

export interface SupplierPriceValidationIssue {
  severity: ValidationSeverity;
  itemCode: string | null;
  code: string;
  message: string;
}

export interface SupplierPriceValidationResult {
  issues: SupplierPriceValidationIssue[];
  canActivate: boolean;
}

export interface SupplierPriceActivateResponse {
  priceList: SupplierPriceListDetail;
  archivedPriceListId: number | null;
}

export interface SupplierPriceCatalog {
  priceList: SupplierPriceListBrief;
  items: SupplierPriceItemMeta[];
}

/** Tình trạng giá của một mẫu cửa NCC (suy ra ở FE từ catalog bảng giá đang hiệu lực, không phải mã từ Backend) */
export type DoorPriceCoverage = 'table' | 'reference' | 'missing' | 'none' | 'unknown';

// ---------- Tính giá ----------
export interface PriceSelection {
  itemCode: string;
  quantity: number;
  variantKey?: string | null;
  lineWidthMm?: number | null;
  lineHeightMm?: number | null;
}

export interface PriceCalcRequest {
  widthMm: number;
  heightMm: number;
  supplierDoorId?: number | null;
  productType?: SupplierProductType | null;
  baseItemCode?: string | null;
  selections: PriceSelection[];
}

export interface PriceLine {
  kind: PriceItemKind;
  itemCode: string;
  name: string;
  /** Ảnh chụp / kết quả giá có thể mang đơn vị mới hơn FE: tra nhãn qua `getPriceUnitLabel` */
  unit: PriceUnit | (string & {});
  /** Có thể là số thập phân */
  quantity: number;
  variantKey: string | null;
  variantLabel: string | null;
  tierLabel: string | null;
  unitPrice: number | null;
  amount: number | null;
  auto: boolean;
  quoteRequired: boolean;
  note: string | null;
}

export interface PriceWarning {
  /** Có thể là mã mới hơn FE: tra nhãn qua `getPriceWarningMeta` */
  code: PriceWarningCode | (string & {});
  severity: PriceWarningSeverity;
  itemCode: string | null;
  message: string;
}

/** Phần chung của kết quả tính và ảnh chụp giá */
export interface PriceBreakdownCore {
  priceListId: number;
  priceListCode: string;
  priceListVersion: number;
  priceListName: string;
  includesVat: boolean;
  includesShipping: boolean;
  includesInstallation: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  widthMm: number;
  heightMm: number;
  baseItemCode: string | null;
  warnings: PriceWarning[];
  /** null nếu chưa đủ giá */
  calculatedTotal: number | null;
  partialSubtotal: number;
  complete: boolean;
}

export interface PriceBreakdown extends PriceBreakdownCore {
  priceListStatus: SupplierPriceStatus;
  lines: PriceLine[];
}

/** Ảnh chụp giá lưu trên vị trí cửa. `lines`/`selections` là null khi người xem bị che chi tiết theo quyền */
export interface SupplierPriceSnapshot extends PriceBreakdownCore {
  schemaVersion: number;
  requestedBaseItemCode: string | null;
  lines: PriceLine[] | null;
  selections: PriceSelection[] | null;
  manualOverride: boolean;
  finalTotal: number | null;
  calculatedAt: string | null;
}

/** Gửi kèm khi tạo vị trí cửa NCC (create/bulk): Backend tính giá, FE không tự cộng */
export interface SupplierPricingInput {
  priceListId: number;
  baseItemCode?: string | null;
  selections: PriceSelection[];
}

export interface PositionPriceRecalcRequest {
  dryRun: boolean;
  priceListId?: number | null;
  baseItemCode?: string | null;
  selections?: PriceSelection[] | null;
}

export interface PositionPriceRecalcResult {
  before: SupplierPriceSnapshot | null;
  after: PriceBreakdown;
  position: ProjectDoorPosition | null;
}

// ---------- Import / export Excel ----------
export interface PriceListImportIssue {
  sheet: string;
  rowIndex: number | null;
  column: string | null;
  severity: ValidationSeverity;
  code: string;
  message: string;
}

export interface PriceListImportPreview {
  header: SupplierPriceListHeader;
  items: SupplierPriceItem[];
  issues: PriceListImportIssue[];
  itemCount: number;
  tierCount: number;
  errorCount: number;
  warningCount: number;
  sourceFileHash: string;
  existingDraftId: number | null;
  duplicateOfPriceListId: number | null;
}

export interface PriceListImportCommitPayload {
  supplierId: number;
  targetPriceListId?: number | null;
  revision?: number | null;
  header: SupplierPriceListHeader;
  items: SupplierPriceItem[];
  sourceFileName?: string | null;
  sourceFileHash?: string | null;
  force: boolean;
}
