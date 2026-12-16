import type { ProjectQuotationUpdatePayload, QuotationDoorItemSnapshot } from '@/types';
import {
  getBaseSellingPrice,
  getBaseSuggestedPrice,
  isSeparatedManual,
} from './quotation-form-utils';

// Hàm thuần cho nháp giá bán của bảng chi tiết bộ cửa (xem use-quotation-price-drafts.ts).
// Giá nhập tay gửi lên BE là giá bộ cửa CHƯA gồm kính bổ sung (`base`); kính cộng riêng theo giá gợi ý.

export type DraftMap = Record<number, string>;

export interface PriceDraftState {
  totalDrafts: DraftMap;
  doorTotalDrafts: DraftMap;
  accDrafts: DraftMap;
}

export interface PriceChanges {
  changedPrices: Record<number, number>;
  clearedIds: Set<number>;
  separatedOverrides: Record<number, { total: number; acc: number }>;
}

const toUnitPriceM2 = (price: number, areaM2: number | undefined): number => {
  const area = areaM2 || 0;
  return area > 0 ? Math.round(price / area) : price;
};

// Đơn giá đ/m² của bộ cửa chưa gồm kính bổ sung (chế độ gộp)
export const getSuggestedUnitPriceM2 = (item: QuotationDoorItemSnapshot): number =>
  toUnitPriceM2(getBaseSuggestedPrice(item), item.areaM2);

export const getSavedUnitPriceM2 = (item: QuotationDoorItemSnapshot): number =>
  toUnitPriceM2(getBaseSellingPrice(item), item.areaM2);

export const getSuggestedDoorUnitPriceM2 = (item: QuotationDoorItemSnapshot): number =>
  toUnitPriceM2(item.doorOnlySuggestedPrice, item.areaM2);

export const getSavedDoorUnitPriceM2 = (item: QuotationDoorItemSnapshot): number =>
  toUnitPriceM2(item.doorOnlySellingPrice, item.areaM2);

// --- Giá có hiệu lực của chế độ tách (đọc nháp, rơi về giá đã lưu / gợi ý) ---

export const resolveDoorLive = (
  item: QuotationDoorItemSnapshot,
  doorTotalDrafts: DraftMap,
): number => {
  const draft = doorTotalDrafts[item.positionId];
  if (draft !== undefined && draft !== '') return Number(draft);
  if (draft === '') return item.doorOnlySuggestedPrice;
  return isSeparatedManual(item) ? item.doorOnlySellingPrice : item.doorOnlySuggestedPrice;
};

export const resolveAccessoryLive = (
  item: QuotationDoorItemSnapshot,
  accDrafts: DraftMap,
): number => {
  if (item.fulfillmentType === 'outsourced') return 0;
  const draft = accDrafts[item.positionId];
  if (draft !== undefined && draft !== '') return Number(draft);
  if (draft === '') return item.accessorySuggestedPrice;
  return isSeparatedManual(item) ? item.accessorySellingPrice : item.accessorySuggestedPrice;
};

// --- Thu thập thay đổi ---

const collectSeparatedChange = (
  item: QuotationDoorItemSnapshot,
  state: PriceDraftState,
  changes: PriceChanges,
) => {
  const id = item.positionId;
  const isOutsourced = item.fulfillmentType === 'outsourced';
  if (state.doorTotalDrafts[id] === undefined && (isOutsourced || state.accDrafts[id] === undefined)) {
    return;
  }
  const door = resolveDoorLive(item, state.doorTotalDrafts);
  const acc = isOutsourced ? 0 : resolveAccessoryLive(item, state.accDrafts);
  const isBackToSuggested =
    door === item.doorOnlySuggestedPrice && (isOutsourced || acc === item.accessorySuggestedPrice);
  const isUnchangedManual =
    isSeparatedManual(item) &&
    door === item.doorOnlySellingPrice &&
    (isOutsourced || acc === item.accessorySellingPrice);

  if (isBackToSuggested) {
    if (isSeparatedManual(item)) changes.clearedIds.add(id);
  } else if (!isUnchangedManual) {
    // Giá bộ cửa gửi lên = cửa + phụ kiện, không gồm kính bổ sung
    changes.separatedOverrides[id] = { total: door + acc, acc };
  }
};

const collectCombinedChange = (
  item: QuotationDoorItemSnapshot,
  state: PriceDraftState,
  changes: PriceChanges,
) => {
  const id = item.positionId;
  const raw = state.totalDrafts[id];
  if (raw === undefined) return;
  if (raw === '') {
    if (item.isManuallyEdited) changes.clearedIds.add(id);
    return;
  }
  const value = Number(raw);
  const current = item.isManuallyEdited ? getBaseSellingPrice(item) : undefined;
  if (Number.isFinite(value) && value >= 0 && value !== current) {
    changes.changedPrices[id] = value;
  }
};

export const collectPriceChanges = (
  items: QuotationDoorItemSnapshot[],
  isSeparated: boolean,
  state: PriceDraftState,
): PriceChanges => {
  const result: PriceChanges = { changedPrices: {}, clearedIds: new Set(), separatedOverrides: {} };
  items.forEach((item) =>
    isSeparated
      ? collectSeparatedChange(item, state, result)
      : collectCombinedChange(item, state, result),
  );
  return result;
};

// --- Payload lưu giá: toàn bộ giá tay (đã lưu + vừa sửa), luôn ở dạng `base` ---

export const buildPricePayload = (
  items: QuotationDoorItemSnapshot[],
  isSeparated: boolean,
  changes: PriceChanges,
): ProjectQuotationUpdatePayload => {
  const manual: Record<number, number> = {};
  const manualAccessory: Record<number, number> = {};
  items.forEach((item) => {
    const id = item.positionId;
    const isOutsourced = item.fulfillmentType === 'outsourced';
    if (changes.clearedIds.has(id)) return;
    const override = changes.separatedOverrides[id];
    if (isSeparated && override) {
      manual[id] = override.total;
      manualAccessory[id] = isOutsourced ? 0 : override.acc;
    } else if (isSeparated && isSeparatedManual(item)) {
      manual[id] = getBaseSellingPrice(item);
      manualAccessory[id] = isOutsourced ? 0 : item.accessorySellingPrice;
    } else if (!isSeparated && changes.changedPrices[id] !== undefined) {
      manual[id] = changes.changedPrices[id];
    } else if (!isSeparated && item.isManuallyEdited) {
      manual[id] = getBaseSellingPrice(item);
    }
  });
  return {
    customSellingPrices: manual,
    customAccessoryPrices: isSeparated ? manualAccessory : undefined,
  };
};
