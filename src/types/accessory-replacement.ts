import type { PricingGroup } from './accessory-category';

export type ReplacementOnDuplicate = 'merge' | 'skip';

export type ReplacementStatus = 'applied' | 'reverted' | 'partially_reverted';

/** `ready|conflict|skipped` chỉ có ở xem trước; `applied|reverted|skipped_conflict` ở kết quả đã áp dụng / hoàn tác */
export type ReplacementComboStatus = 'ready' | 'conflict' | 'skipped' | 'applied' | 'reverted' | 'skipped_conflict';

export type ReplacementIssueCode =
  | 'DEFAULT_FLAG_LOST'
  | 'OVERRIDE_ORPHAN_NOT_COUNTED'
  | 'UNIT_MISMATCH'
  | 'DUPLICATE_IN_COMBO'
  | 'SYSTEM_COPY_CREATED'
  | 'PRICING_GROUP_CHANGED'
  | 'ZERO_COST_PRICE'
  | 'NO_COMBO_AFFECTED'
  | 'CATALOG_CODE_CONFLICT';

export interface ReplacementIssue {
  code: ReplacementIssueCode;
  message: string;
}

export interface ReplacementAccessoryInfo {
  id: number;
  code: string | null;
  name: string;
  /** Mã tiếng Anh (`set`, `pcs`...) */
  unit: string | null;
  costPrice: number;
  isActive: boolean;
  pricingGroup: PricingGroup | null;
}

export interface ReplacementPreviewLine {
  note: string | null;
  oldQuantity: number;
  newQuantity: number;
  duplicate: boolean;
}

export interface ReplacementPreviewCombo {
  comboId: number;
  sourceComboId: number | null;
  code: string;
  name: string;
  brandName: string | null;
  applyFor: string;
  isActive: boolean;
  isSystem: boolean;
  willCreateOwnCopy: boolean;
  losesDefaultFlag: boolean;
  lines: ReplacementPreviewLine[];
  oldTotalComboPrice: number;
  /** Chênh lệch giá vốn mỗi bộ của combo này */
  costDelta: number;
  status: ReplacementComboStatus;
  warnings: ReplacementIssue[];
}

export interface ReplacementSummary {
  comboCount: number;
  lineCount: number;
  ownCopyCount: number;
  costDeltaPerSet: number;
  pricingGroupOld: PricingGroup | null;
  pricingGroupNew: PricingGroup | null;
}

export interface ReplacementPreview {
  oldAccessory: ReplacementAccessoryInfo;
  newAccessory: ReplacementAccessoryInfo;
  blockers: ReplacementIssue[];
  warnings: ReplacementIssue[];
  combos: ReplacementPreviewCombo[];
  summary: ReplacementSummary;
  previewToken: string;
}

export interface ReplacementRequest {
  oldAccessoryId: number;
  newAccessoryId: number;
  unitMismatchConfirmed: boolean;
  onDuplicate: ReplacementOnDuplicate;
  /** null = mọi combo chứa phụ kiện cũ */
  comboIds: number[] | null;
  reason: string | null;
}

export interface ReplacementApplyRequest extends ReplacementRequest {
  previewToken: string;
  pricingNoticeConfirmed: boolean;
}

export interface ReplacementComboItem {
  accessoryId: number | null;
  accessoryCode: string | null;
  accessoryName: string | null;
  unit: string | null;
  quantity: number;
  note: string | null;
}

export interface ReplacementResultCombo {
  sourceComboId: number | null;
  comboId: number;
  code: string;
  name: string;
  shadowCreated: boolean;
  beforeTotal: number;
  afterTotal: number;
  status: ReplacementComboStatus;
  /** Lý do khi `skipped_conflict` */
  message: string | null;
  /** Chỉ có ở chi tiết (`GET /{id}`); nơi khác là null */
  beforeItems: ReplacementComboItem[] | null;
  afterItems: ReplacementComboItem[] | null;
}

export interface ReplacementListItem {
  id: number;
  oldAccessoryId: number | null;
  newAccessoryId: number | null;
  oldCode: string | null;
  oldName: string;
  newCode: string | null;
  newName: string;
  onDuplicate: ReplacementOnDuplicate;
  status: ReplacementStatus;
  comboCount: number;
  reason: string | null;
  createdById: string | null;
  createdByName: string | null;
  createdAt: string;
  revertedAt: string | null;
  revertedById: string | null;
  revertedByName: string | null;
}

export interface ReplacementDetail extends ReplacementListItem {
  combos: ReplacementResultCombo[];
}

export interface ReplacementQueryParams {
  oldAccessoryId?: number;
  newAccessoryId?: number;
  status?: ReplacementStatus;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
