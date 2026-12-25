import type { CompanyInfo, Letterhead } from './organization-profile';
import type { ProgressStepCode } from './cutting-plan';
import type { SupplierPriceSnapshot, SupplierPricingInput } from './supplier-price';
import type { ESignature } from './handover';
import type { Customer } from './customer';
import type { User } from './user';
import type { Brand, BrandColor } from './brand';
import type { DoorSeries } from './door-series';
import type { Door } from './door';
import type {
  DoorFulfillmentType,
  PositionCostStatus,
  PositionVisualMode,
  SupplierBrief,
  SupplierDoorBrief,
} from './supplier-door';

export type ProjectStatus =
  | 'draft'
  | 'surveying'
  | 'designing'
  | 'quotation'
  | 'contract'
  | 'producing'
  | 'installing'
  | 'completed'
  | 'cancelled';

export interface ProjectFloorItem {
  id: number;
  projectId: number;
  name: string;
  orderIndex: number;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  _can?: { update?: boolean; delete?: boolean };
  id: number;
  code: string;
  name: string;
  customerId: number;
  status: ProjectStatus;
  note: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  defaultBrandId: number | null;
  defaultSeriesId: number | null;
  defaultColorId: number | null;
  startDate: string | null;
  targetDate: string | null;
  expectedDate?: string | null;
  handoverDate: string | null;
  warrantyMonths?: number;
  warrantyStartDate?: string | null;
  warrantyEndDate: string | null;
  totalPositions: number;
  totalAreaM2: number;
  totalAluminumKg: number;
  /** Số lần đã lưu báo giá (lập mới, cập nhật, đồng bộ) */
  quotationSaveCount: number;
  /** Đã lập báo giá: không đổi được tên dự án, khách hàng, địa chỉ */
  isInfoLocked: boolean;
  customer?: Pick<Customer, 'id' | 'name' | 'phone'> | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail extends Project {
  customer: Customer | null;
  user: User | null;
  defaultBrand: Brand | null;
  defaultSeries: DoorSeries | null;
  defaultColor: BrandColor | null;
  floors: ProjectFloorItem[];
}

export interface ProjectCreate {
  code?: string;
  name: string;
  customerId: number;
  status?: ProjectStatus;
  note?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  defaultBrandId?: number | null;
  defaultSeriesId?: number | null;
  defaultColorId?: number | null;
  startDate?: string;
  targetDate?: string;
  handoverDate?: string;
  warrantyEndDate?: string;
}

export interface ProjectUpdate {
  name?: string;
  customerId?: number;
  status?: ProjectStatus;
  note?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  defaultBrandId?: number | null;
  defaultSeriesId?: number | null;
  defaultColorId?: number | null;
  startDate?: string;
  targetDate?: string;
  handoverDate?: string;
  warrantyMonths?: number;
  warrantyEndDate?: string;
}

export interface ProjectQueryParams {
  search?: string;
  customerId?: number;
  userId?: string;
  status?: ProjectStatus;
  code?: string;
  offset?: number;
  limit?: number;
}

export interface ProjectStatsResponse {
  total: number;
  planning: number;
  quoting: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface ProjectActivity {
  id: number;
  projectId: number;
  userId: string | null;
  actorType: string;
  actionType: string;
  actionCategory: string;
  actionTitle: string;
  targetType: string | null;
  targetId: number | null;
  targetName: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
  user?: Pick<User, 'id' | 'fullName' | 'email'> | null;
}


export interface ProjectActivityQueryParams {
  projectId?: number;
  actionCategory?: string;
  actionType?: string;
  userId?: string;
  offset?: number;
  limit?: number;
}

// Lịch sử tương tác của một bộ cửa
export type DoorHistoryEvent =
  | 'created'
  | 'duplicated'
  | 'updated'
  | 'design_saved'
  | 'measured'
  | 'supplier_quoted'
  | 'supplier_price_recalculated'
  | 'progress_forward'
  | 'progress_backward'
  | 'group_synced'
  | 'detached'
  | 'option_changed';

export type DoorHistoryField =
  | 'code'
  | 'description'
  | 'floor'
  | 'door_type'
  | 'width'
  | 'height'
  | 'template_door'
  | 'brand'
  | 'door_series'
  | 'color'
  | 'aluminum_color'
  | 'hardware_color'
  | 'glass'
  | 'measure_note'
  | 'fulfillment_type'
  | 'supplier'
  | 'supplier_door'
  | 'cost_status'
  | 'supplier_cost_price'
  | 'supplier_price_list'
  | 'supplier_price_items'
  | 'installation_included'
  | 'visual_mode'
  | 'custom_image'
  | 'frame_shape'
  | 'frame_profile'
  | 'sash_profile'
  | 'mullion_profile'
  | 'bead_profile'
  | 'accessories'
  | 'accessory_combos'
  | 'cell_layout'
  | 'cell_sash_type'
  | 'cell_glass'
  | 'cell_profile'
  | 'gaskets'
  | 'extras'
  | 'progress_status'
  | 'group'
  | 'other';

export type DoorHistoryCategory =
  | 'size'
  | 'profile'
  | 'series'
  | 'template'
  | 'glass'
  | 'accessory'
  | 'color'
  | 'drawing'
  | 'info'
  | 'supply';

export type DoorHistoryValue = string | number | boolean | null;

export interface DoorHistoryChange {
  field: DoorHistoryField;
  /** Vị trí thay đổi trong bản vẽ hoặc tên phụ kiện, ví dụ "Ô 2 · cánh trái" */
  scope: string | null;
  before: DoorHistoryValue;
  after: DoorHistoryValue;
}

export interface DoorPositionHistoryItem {
  id: string;
  createdAt: string;
  actor: { id: string; fullName: string; avatar: string | null } | null;
  actorType: 'user' | 'system';
  eventType: DoorHistoryEvent;
  title: string;
  note: string | null;
  /** Mã cửa gốc khi thay đổi lan sang từ cửa cùng nhóm */
  syncedFromCode: string | null;
  evidenceCount: number;
  /** false: log cũ không còn giá trị trước và sau */
  hasDetail: boolean;
  changes: DoorHistoryChange[];
}

// Module 002: Tầng & Vị trí cửa
export type DoorPositionStatus =
  | 'draft'
  | 'awaiting_measure'
  | 'surveyed'
  | 'designed'
  | 'approved'
  | 'producing'
  | 'factory_done'
  | 'delivering'
  | 'delivered'
  | 'installing'
  | 'installed'
  | 'accepted'
  | 'completed'
  | 'cancelled';

export interface ProjectFloor {
  id: number;
  projectId: number;
  name: string;
  nameNormalized: string;
  orderIndex: number;
  note?: string | null;
  doorsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFloorCreate {
  name: string;
  orderIndex?: number;
  note?: string;
}

export interface ProjectFloorUpdate {
  name?: string;
  orderIndex?: number;
  note?: string;
}

export interface ProjectDoorPosition {
  id: number;
  projectId: number;
  floorId: number;
  code: string;
  description?: string | null;
  doorType: 'door' | 'window' | string;
  templateDoorId?: number | null;
  width: number;
  height: number;
  areaM2: number;
  aluminumKg: number;
  brandId?: number | null;
  doorSeriesId?: number | null;
  colorId?: number | null;
  glassId?: number | null;

  status: DoorPositionStatus;
  qrCodeToken: string;
  qrUrl?: string | null;
  revision: number;
  /** UUID nhóm: các cửa cùng thiết kế gộp 1 card (null = cửa đơn, kể cả dữ liệu cũ) */
  doorGroupId: string | null;
  /** Khác null: cửa do APEX tạo trong loạt này và chưa có người kiểm */
  apexBatchId: string | null;
  isMeasured?: boolean;
  measuredAt?: string | null;
  measureNote?: string | null;
  /** Đã nằm trong hợp đồng đang cho phép sản xuất (null: dự án chưa có hợp đồng đã ký) */
  isContracted?: boolean | null;
  systemConfig?: Record<string, unknown> | null;
  fulfillmentType: DoorFulfillmentType;
  supplierId: number | null;
  supplierDoorId: number | null;
  costStatus: PositionCostStatus;
  supplierCostPrice: number;
  /** Bảng giá NCC đã dùng tính giá vốn (null = nhập tay / dự phòng theo m²) */
  supplierPriceListId?: number | null;
  /** Ảnh chụp giá lúc tính; `lines`/`selections` null khi thiếu quyền xem chi tiết */
  supplierPriceSnapshot?: SupplierPriceSnapshot | null;
  /** Độ dày tường (mm) dùng tính giá vốn cửa nhập; null = chưa nhập */
  wallThicknessMm: number | null;
  isInstallationIncluded: boolean;
  customImagePath: string | null;
  visualMode: PositionVisualMode;
  createdAt: string;
  updatedAt: string;
  floor?: Pick<ProjectFloor, 'id' | 'name'> | null;
  templateDoor?: Pick<Door, 'id' | 'code' | 'name'> | null;
  brand?: Pick<Brand, 'id' | 'name'> | null;
  doorSeries?: Pick<DoorSeries, 'id' | 'name'> | null;
  color?: Pick<BrandColor, 'id' | 'name' | 'colorHex'> | null;
  supplier?: SupplierBrief | null;
  supplierDoor?: SupplierDoorBrief | null;
}

/** Lý do một cửa được giữ lại khi hoàn tác loạt APEX tạo */
export type ApexBatchSkipReason = 'edited' | 'status_changed' | 'in_contract' | 'in_production' | 'in_glass_order';

export interface ApexBatchUndoResult {
  deletedCodes: string[];
  skipped: Array<{ code: string; reason: ApexBatchSkipReason }>;
}

export type ApexEditUndoSkipReason = 'edited' | 'locked' | 'deleted' | 'snapshot_missing';

export interface ApexEditUndoResult {
  restoredCount: number;
  restoredCodes: string[];
  skipped: Array<{ code: string; reason: ApexEditUndoSkipReason }>;
}

export interface ApexBatchReviewResult {
  updatedCount: number;
}

/** Lý do không được tính lại BOM của vị trí cửa */
export type PositionBomBlockedReason = 'locked' | 'glass_ordered' | 'outsourced';

export interface PositionBomStatus {
  isOutdated: boolean;
  blockedReason: PositionBomBlockedReason | null;
  isContracted: boolean;
  currentAluminumKg: number;
  newAluminumKg: number | null;
  revision: number;
}

export interface PositionBomRefreshResponse {
  changed: boolean;
  previousAluminumKg: number;
  position: ProjectDoorPosition;
}

export interface ProjectDoorPositionCreate {
  projectId: number;
  code: string;
  floorId?: number;
  floorName?: string;
  description?: string;
  doorType?: string;
  templateDoorId?: number;
  width: number;
  height: number;
  brandId?: number;
  doorSeriesId?: number;
  colorId?: number;
  glassId?: number;

  status?: DoorPositionStatus;
  systemConfig?: Record<string, unknown>;
  fulfillmentType?: DoorFulfillmentType;
  supplierId?: number | null;
  supplierDoorId?: number | null;
  costStatus?: PositionCostStatus;
  supplierCostPrice?: number | null;
  /** Tính giá vốn theo bảng giá đại lý NCC; Backend tự tính, FE chỉ gửi lựa chọn */
  supplierPricing?: SupplierPricingInput | null;
  isInstallationIncluded?: boolean;
  visualMode?: PositionVisualMode;
}

export interface ProjectDoorPositionBulkCreate {
  projectId: number;
  floorId?: number;
  floorName?: string;
  /** Sinh mã `{baseCode}-01…`; bắt buộc có `baseCode` hoặc `codes` */
  baseCode?: string | null;
  /** Mã từng cửa, độ dài = quantity, 1..50 ký tự, không chứa dấu , hoặc ; */
  codes?: string[] | null;
  /** Mặc định true: từ 2 cửa trở lên cùng 1 nhóm (1 card) */
  groupDoors?: boolean;
  quantity: number;
  description?: string;
  doorType?: string;
  templateDoorId?: number;
  width: number;
  height: number;
  brandId?: number;
  doorSeriesId?: number;
  colorId?: number;
  glassId?: number;

  systemConfig?: Record<string, unknown>;
  fulfillmentType?: DoorFulfillmentType;
  supplierId?: number | null;
  supplierDoorId?: number | null;
  costStatus?: PositionCostStatus;
  supplierCostPrice?: number | null;
  /** Tính giá vốn theo bảng giá đại lý NCC; Backend tự tính, FE chỉ gửi lựa chọn */
  supplierPricing?: SupplierPricingInput | null;
  isInstallationIncluded?: boolean;
  visualMode?: PositionVisualMode;
  measureNote?: string;
}

export interface ProjectDoorPositionUpdate {
  code?: string;
  floorId?: number;
  floorName?: string;
  description?: string;
  /** Ghi chú của bộ cửa; chuỗi rỗng để xóa */
  measureNote?: string;
  doorType?: string;
  templateDoorId?: number;
  width?: number;
  height?: number;
  brandId?: number;
  doorSeriesId?: number;
  colorId?: number;
  glassId?: number;

  status?: DoorPositionStatus;
  systemConfig?: Record<string, unknown>;
  revision?: number;
  fulfillmentType?: DoorFulfillmentType;
  supplierId?: number | null;
  supplierDoorId?: number | null;
  costStatus?: PositionCostStatus;
  supplierCostPrice?: number | null;
  isInstallationIncluded?: boolean;
  visualMode?: PositionVisualMode;
}

export interface ProjectDoorPositionDuplicate {
  newCode?: string;
  newFloorId?: number;
  newFloorName?: string;
}

export interface ProjectDoorPositionGroupMembersCreate {
  codes: string[];
}

export interface ProjectDoorPositionGroupDuplicate {
  codes: string[];
  floorId?: number;
}

export interface ProjectDoorPositionGroupDeleteResult {
  deletedPositionIds: number[];
  deletedCodes: string[];
}

export interface MeasurePositionRequest {
  width: number;
  height: number;
  measureNote?: string;
}

export interface MeasurePositionResponse {
  positionId: number;
  positionCode: string;
  width: number;
  height: number;
  areaM2: number;
  isMeasured: boolean;
  measuredAt?: string | null;
  toleranceExceeded: boolean;
  toleranceDiffMm: number;
  warningMessage?: string | null;
  /** Kích thước đo khác nhóm nên cửa đã tự tách khỏi nhóm */
  detachedFromGroup: boolean;
}

// Module 004: Hợp đồng & Sổ cái thanh toán
export interface ContractMilestoneInput {
  milestoneOrder: number;
  installmentName: string;
  percentage: number;
  expectedAmount?: number;
  dueDate?: string;
  note?: string;
}

export interface ContractTerms {
  // Nội dung soạn thảo gộp chung (Cơ chế, Điều khoản, Chính sách)
  content?: string;
  // Dữ liệu cũ tách 3 phần: chỉ đọc để gộp khi hiển thị, sẽ bị bỏ khi lưu lại
  mechanism?: string;
  clauses?: string;
  policy?: string;
  // Các khóa do hệ thống quản lý (thay thế, hủy...) được giữ nguyên khi gửi lại
  [systemKey: string]: unknown;
}

// Thông tin Bên A hiển thị trên hợp đồng (camelCase ở UI, được chuyển đổi khi lưu - xem contract-party.ts)
export interface ContractPartyA {
  name: string;
  identityCard: string;
  birthDate: string;
  identityIssuedDate: string;
  address: string;
  siteAddress: string;
  phone: string;
}

// Dữ liệu thô của snapshot hai bên do backend lưu (khóa dạng snake_case)
export interface ContractPartySnapshot {
  party_a?: Record<string, string | null | undefined>;
}

export interface ContractUpdatePayload {
  contractName?: string;
  contractTerms?: ContractTerms;
  note?: string;
}

export interface ContractCreatePayload {
  contractTerms?: ContractTerms;
  partyAOverride?: Record<string, string>;
  quotationId?: number;
  contractName?: string;
  contractDate?: string;
  milestones?: ContractMilestoneInput[];
  note?: string;
}

export interface ContractCancelPayload {
  reason?: string;
  note?: string;
}

export interface ProjectContractItem {
  id: number;
  projectId: number;
  quotationId: number;
  parentContractId?: number | null;
  contractCode: string;
  contractName: string;
  kind: 'main' | 'appendix';
  status: 'draft' | 'sent' | 'signed' | 'active' | 'completed' | 'cancelled';
  contractDate?: string | null;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  replacedContractCode?: string | null;
  replacedByContractId?: number | null;
  inheritedPaidAmount: number;
  signatures?: ESignature[];
  contractTerms?: ContractTerms | null;
  partySnapshot?: ContractPartySnapshot | null;
  /** Bên B: chốt lúc lập; hợp đồng cũ lấy theo hồ sơ doanh nghiệp hiện hành */
  sellerInfo: CompanyInfo;
  contractFileUrl?: string | null;
  note?: string | null;
  createdAt: string;
  updatedAt: string;
  payments?: ProjectPaymentMilestoneItem[];
}

export interface ProjectPaymentMilestoneItem {
  id: number;
  projectId: number;
  contractId: number;
  milestoneOrder: number;
  installmentName: string;
  percentage: number;
  expectedAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate?: string | null;
  status: 'pending' | 'partial' | 'completed' | 'overdue';
  note?: string | null;
}

export interface ProjectLedgerSummary {
  projectId: number;
  totalContractValue: number;
  totalCollected: number;
  remainingDebt: number;
  totalTransactionsCount: number;
  isFullyPaid: boolean;
}

export interface PaymentTransactionItem {
  id: number;
  transactionCode: string;
  projectId: number;
  paymentInstallmentId?: number | null;
  contractId?: number | null;
  amount: number;
  transactionType: 'collection' | 'refund' | 'reversal';
  paymentMethod: 'cash' | 'bank_transfer' | 'card' | 'e_wallet' | 'other';
  bankReference?: string | null;
  transactionDate: string;
  receiptImage?: string | null;
  reversalOfId?: number | null;
  note?: string | null;
  createdAt: string;
}

export interface PaymentTransactionCreatePayload {
  projectId: number;
  paymentInstallmentId?: number;
  contractId?: number;
  amount: number;
  transactionType?: 'collection' | 'refund';
  paymentMethod?: string;
  bankReference?: string;
  receiptImage?: string;
  note?: string;
}

export interface PaymentTransactionReversalPayload {
  reversalOfId: number;
  note: string;
}

// Module 005: Lệnh sản xuất, KCS, Thẻ A4 & Tiến độ
export interface ProductionOrderCreatePayload {
  name: string;
  startDate?: string;
  dueDate?: string;
  positionIds: number[];
  note?: string;
  kind?: 'normal' | 'rework';
  reworkReason?: string;
}

export interface ProductionOrderItem {
  id: number;
  productionOrderId: number;
  positionId: number;
  status: 'in_progress' | 'completed' | 'cancelled';
  positionCode?: string;
  doorName?: string;
  floorName?: string;
  width?: number;
  height?: number;
  areaM2?: number;
  isStale?: boolean;
}

export interface ProductionOrder {
  id: number;
  projectId: number;
  code: string;
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  kind?: 'normal' | 'rework';
  reworkReason?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  note?: string | null;
  totalItems: number;
  completedItems: number;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
  items?: ProductionOrderItem[];
}

export interface CancelOrderPreviewDoor {
  positionId: number;
  positionCode: string;
  doorName: string;
  progressStatus: ProgressStepCode;
  itemStatus: 'in_progress' | 'completed' | 'cancelled';
}

export interface CancelOrderPreviewReceipt {
  id: number;
  code: string;
  approvedAt: string | null;
}

/** Kết quả xem trước khi hủy lệnh sản xuất. */
export interface CancelOrderPreview {
  orderId: number;
  orderCode: string;
  orderStatus: ProductionOrder['status'];
  doors: CancelOrderPreviewDoor[];
  /** null khi người gọi không có quyền đọc phiếu kho. */
  approvedExportReceipts: CancelOrderPreviewReceipt[] | null;
  approvedExportReceiptCount: number;
  draftReceiptCount: number;
  hasFinishedDoors: boolean;
  blockedReason: string | null;
  canCancel: boolean;
}

export interface ProgressStepStatus {
  isDone: boolean;
  isCurrent: boolean;
  updatedAt?: string | null;
  updatedByName?: string | null;
  note?: string | null;
  evidenceCount: number;
}

export interface ProgressMatrixItem {
  positionId: number;
  positionCode: string;
  positionName?: string | null;
  doorName: string;
  floorName: string;
  width: number;
  height: number;
  areaM2: number;
  fulfillmentType?: DoorFulfillmentType;
  supplierName?: string | null;
  currentStatus: ProgressStepCode;
  /** Lệnh sản xuất còn hiệu lực đang giữ cửa này (null nếu không thuộc lệnh nào). */
  productionOrderId: number | null;
  productionOrderCode: string | null;
  surveyed: ProgressStepStatus;
  producing: ProgressStepStatus;
  factoryDone: ProgressStepStatus;
  delivered?: ProgressStepStatus;
  installed: ProgressStepStatus;
  accepted: ProgressStepStatus;
}

export interface ProjectProgressMatrix {
  projectId: number;
  items: ProgressMatrixItem[];
  totalPositions: number;
  factoryProgressPercent: number;
  overallWeightedProgressPercent: number;
}

export interface ProductionSheetProfileItem {
  profileCode: string;
  profileName: string;
  cutLengthMm: number;
  cutAngle: string;
  quantity: number;
  barType: string;
  weightKg?: number | null;
  stockSource?: string | null;
  openDirection?: string | null;
}

export interface ProductionSheetGlassItem {
  glassName: string;
  widthMm: number;
  heightMm: number;
  areaM2: number;
  quantity: number;
}

export interface ProductionSheetGasketItem {
  code?: string;
  name?: string;
  lengthM?: number;
  unit?: string;
}

export interface ProductionSheetAccessoryItem {
  accessoryCode?: string | null;
  accessoryName: string;
  quantity: number;
  unit: string;
}

export interface ProductionSheetReinforcementItem {
  accessoryCode?: string | null;
  accessoryName?: string | null;
  name?: string | null;
  qty?: number;
  quantity?: number;
  unit?: string;
}

export interface ProductionSheet {
  orderCode?: string | null;
  orderName?: string | null;
  positionId: number;
  positionCode: string;
  positionName?: string | null;
  doorName: string;
  floorId?: number | null;
  floorName: string;
  doorType?: string | null;
  width: number;
  height: number;
  areaM2: number;
  quantity?: number;
  measureNote?: string | null;
  brandName?: string | null;
  seriesName?: string | null;
  colorName?: string | null;
  imagePath?: string | null;
  totalWeightKg: number;
  isEstimated: boolean;
  fulfillmentType?: DoorFulfillmentType;
  supplierName?: string | null;
  specification?: string | null;
  visualMode?: PositionVisualMode;
  customImagePath?: string | null;
  catalogImagePath?: string | null;
  profiles: ProductionSheetProfileItem[];
  glasses: ProductionSheetGlassItem[];
  gaskets: ProductionSheetGasketItem[];
  accessories: ProductionSheetAccessoryItem[];
  reinforcements: ProductionSheetReinforcementItem[];
  systemConfig?: Record<string, unknown> | null;
  qrUrl?: string | null;
  qrImage?: string | null;
  seller: Letterhead;
}

export interface ProjectTechnicalSheetsParams {
  floorId?: number;
  fulfillmentType?: DoorFulfillmentType;
}





// Đối chiếu chi phí Dự toán / Đã ghi sổ / Chưa hạch toán của dự án
export type BudgetReconciliationStatus = 'no_quotation' | 'within_budget' | 'warning_near_limit' | 'over_budget';
export type CostAccrualSourceType = 'warehouse_receipt' | 'glass_order';
export type CostAccrualStatus = 'approved' | 'delivered' | 'assembled';

export interface CostReconciliationQuotation {
  quotationId: number;
  quotationCode: string;
  quotationName: string;
  version: number;
  status: string;
  isLocked: boolean;
  totalAmountBeforeVat: number;
  totalAmount: number;
}

export interface CostReconciliationEstimated {
  materialCost: number;
  aluminumWasteCost: number;
  laborCost: number;
  otherCost: number;
  managementCost: number;
  totalCost: number;
  expectedRevenue: number;
  expectedProfit: number;
}

export interface CostReconciliationPosted {
  directMaterialCost: number;
  directLaborCost: number;
  factoryOverheadCost: number;
  subcontractCost: number;
  otherExpenseCost: number;
  totalCost: number;
  revenue: number;
}

export interface CostAccrualItem {
  sourceType: CostAccrualSourceType;
  sourceId: number;
  code: string;
  receiptReason: string | null;
  status: CostAccrualStatus;
  occurredAt: string | null;
  /** Âm với phiếu nhập lại */
  amount: number;
  hasDraftVoucher: boolean;
}

export interface CostReconciliationAccruals {
  warehouseExportCost: number;
  /** Số dương, hiển thị là khoản trừ */
  warehouseReturnAmount: number;
  glassOrderCost: number;
  totalCost: number;
  items: CostAccrualItem[];
}

export interface CostReconciliationComparison {
  estimatedCost: number | null;
  actualPostedCost: number;
  unpostedAccrualCost: number;
  actualTotalCost: number;
  /** Dương = còn trong dự toán */
  budgetVariance: number | null;
  usagePct: number | null;
  /** null: không được xem giá vốn */
  budgetStatus: BudgetReconciliationStatus | null;
}

export interface ProjectCostReconciliation {
  projectId: number;
  projectCode: string;
  projectName: string;
  quotation: CostReconciliationQuotation | null;
  /** null: chưa có báo giá hoặc không được xem giá vốn */
  estimated: CostReconciliationEstimated | null;
  actualPostedGl: CostReconciliationPosted;
  unpostedAccruals: CostReconciliationAccruals;
  comparison: CostReconciliationComparison;
}
