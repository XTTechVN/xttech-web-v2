'use client';

import { useMemo, useState } from 'react';
import type { ProjectQuotationUpdatePayload, QuotationDoorItemSnapshot } from '@/types';
import { getBaseSellingPrice, getBaseSuggestedPrice, isSeparatedManual } from '../utils/quotation-form-utils';
import {
  buildPricePayload,
  collectPriceChanges,
  getSavedUnitPriceM2,
  getSuggestedDoorUnitPriceM2,
  getSuggestedUnitPriceM2,
  getSavedDoorUnitPriceM2,
  resolveAccessoryLive,
  resolveDoorLive,
  type DraftMap,
} from '../utils/quotation-price-drafts';

/**
 * Quản lý giá bán linh hoạt 2 chiều (Đơn giá đ/m² <-> Thành tiền đ)
 * Hỗ trợ áp dụng hàng loạt và chuẩn hóa cho cả 2 chế độ báo giá.
 * Giá nhập tay (chế độ gộp: ô đơn giá và Thành tiền) là giá bộ cửa CHƯA gồm kính bổ sung;
 * kính bổ sung cộng riêng theo giá gợi ý (`getExtraGlassLive`).
 */
export function useQuotationPriceDrafts(
  items: QuotationDoorItemSnapshot[],
  isSeparated: boolean,
  vatPercent: number = 10,
) {
  // Combined mode drafts
  const [unitPriceM2Drafts, setUnitPriceM2Drafts] = useState<DraftMap>({});
  const [totalDrafts, setTotalDrafts] = useState<DraftMap>({});

  // Separated mode drafts
  const [doorUnitM2Drafts, setDoorUnitM2Drafts] = useState<DraftMap>({});
  const [doorTotalDrafts, setDoorTotalDrafts] = useState<DraftMap>({});
  const [accDrafts, setAccDrafts] = useState<DraftMap>({});

  const resetDrafts = () => {
    setUnitPriceM2Drafts({});
    setTotalDrafts({});
    setDoorUnitM2Drafts({});
    setDoorTotalDrafts({});
    setAccDrafts({});
  };

  // --- Giá có hiệu lực (Live) ---

  const getUnitPriceM2Live = (item: QuotationDoorItemSnapshot): number => {
    const draft = unitPriceM2Drafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return getSuggestedUnitPriceM2(item);
    return item.isManuallyEdited ? getSavedUnitPriceM2(item) : getSuggestedUnitPriceM2(item);
  };

  const getDoorUnitPriceM2Live = (item: QuotationDoorItemSnapshot): number => {
    const draft = doorUnitM2Drafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return getSuggestedDoorUnitPriceM2(item);
    return isSeparatedManual(item)
      ? getSavedDoorUnitPriceM2(item)
      : getSuggestedDoorUnitPriceM2(item);
  };

  const getDoorLive = (item: QuotationDoorItemSnapshot): number =>
    resolveDoorLive(item, doorTotalDrafts);

  const getAccessoryLive = (item: QuotationDoorItemSnapshot): number =>
    resolveAccessoryLive(item, accDrafts);

  // Kính bổ sung luôn cộng riêng: có nháp hoặc chưa là giá tay thì theo giá gợi ý,
  // ngược lại theo giá đã lưu (dùng chung cho chế độ gộp và tách)
  const getExtraGlassLive = (item: QuotationDoorItemSnapshot): number => {
    if (item.fulfillmentType === 'outsourced') return 0;
    const id = item.positionId;
    const hasDraft = isSeparated
      ? doorTotalDrafts[id] !== undefined || accDrafts[id] !== undefined
      : totalDrafts[id] !== undefined;
    const isManual = isSeparated ? isSeparatedManual(item) : item.isManuallyEdited;
    return hasDraft || !isManual
      ? (item.extraGlassSuggestedPrice ?? 0)
      : (item.extraGlassSellingPrice ?? 0);
  };

  // Giá bộ cửa chưa gồm kính bổ sung (chế độ gộp)
  const getBaseLive = (item: QuotationDoorItemSnapshot): number => {
    const draft = totalDrafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return getBaseSuggestedPrice(item);
    return item.isManuallyEdited ? getBaseSellingPrice(item) : getBaseSuggestedPrice(item);
  };

  // Tổng bộ = cửa (+ phụ kiện) + kính bổ sung
  const getTotalLive = (item: QuotationDoorItemSnapshot): number =>
    isSeparated
      ? getDoorLive(item) + getExtraGlassLive(item) + getAccessoryLive(item)
      : getBaseLive(item) + getExtraGlassLive(item);

  const isBelowCostLive = (item: QuotationDoorItemSnapshot): boolean => {
    // Giá vốn bị BE lược (thiếu quyền xem đủ): không đánh giá được
    if (item.costPrice === undefined) return false;
    const totalLive = getTotalLive(item);
    const vatFactor = 1.0 + (vatPercent || 0) / 100;
    const netLive = vatFactor > 0 ? totalLive / vatFactor : totalLive;
    return netLive < item.costPrice;
  };

  const isManualLive = (item: QuotationDoorItemSnapshot): boolean => {
    const id = item.positionId;
    if (isSeparated) {
      const isOutsourced = item.fulfillmentType === 'outsourced';
      if (doorTotalDrafts[id] === undefined && (isOutsourced || accDrafts[id] === undefined)) {
        return isSeparatedManual(item);
      }
      return !(
        getDoorLive(item) === item.doorOnlySuggestedPrice &&
        (isOutsourced || getAccessoryLive(item) === item.accessorySuggestedPrice)
      );
    }
    const draft = totalDrafts[id];
    if (draft === '') return false;
    if (draft !== undefined) return true;
    return item.isManuallyEdited;
  };

  // --- Setters đồng bộ 2 chiều (Bidirectional) ---

  const setUnitPriceM2Draft = (item: QuotationDoorItemSnapshot, digits: string) => {
    const id = item.positionId;
    if (digits === '') {
      setUnitPriceM2Drafts((prev) => ({ ...prev, [id]: '' }));
      setTotalDrafts((prev) => ({ ...prev, [id]: '' }));
      return;
    }
    const unitPrice = Number(digits);
    const total = Math.round(unitPrice * (item.areaM2 || 0));
    setUnitPriceM2Drafts((prev) => ({ ...prev, [id]: digits }));
    setTotalDrafts((prev) => ({ ...prev, [id]: String(total) }));
  };

  const setTotalPriceDraft = (item: QuotationDoorItemSnapshot, digits: string) => {
    const id = item.positionId;
    if (digits === '') {
      setUnitPriceM2Drafts((prev) => ({ ...prev, [id]: '' }));
      setTotalDrafts((prev) => ({ ...prev, [id]: '' }));
      return;
    }
    setTotalDrafts((prev) => ({ ...prev, [id]: digits }));
    if (item.fulfillmentType === 'outsourced') return;
    const total = Number(digits);
    const unitM2 = item.areaM2 > 0 ? Math.round(total / item.areaM2) : total;
    setUnitPriceM2Drafts((prev) => ({ ...prev, [id]: String(unitM2) }));
  };

  const setDoorUnitPriceM2Draft = (item: QuotationDoorItemSnapshot, digits: string) => {
    const id = item.positionId;
    if (digits === '') {
      setDoorUnitM2Drafts((prev) => ({ ...prev, [id]: '' }));
      setDoorTotalDrafts((prev) => ({ ...prev, [id]: '' }));
      return;
    }
    const unitPrice = Number(digits);
    const total = Math.round(unitPrice * (item.areaM2 || 0));
    setDoorUnitM2Drafts((prev) => ({ ...prev, [id]: digits }));
    setDoorTotalDrafts((prev) => ({ ...prev, [id]: String(total) }));
  };

  const setDoorTotalPriceDraft = (item: QuotationDoorItemSnapshot, digits: string) => {
    const id = item.positionId;
    if (digits === '') {
      setDoorUnitM2Drafts((prev) => ({ ...prev, [id]: '' }));
      setDoorTotalDrafts((prev) => ({ ...prev, [id]: '' }));
      return;
    }
    setDoorTotalDrafts((prev) => ({ ...prev, [id]: digits }));
    if (item.fulfillmentType === 'outsourced') return;
    const total = Number(digits);
    const unitM2 = item.areaM2 > 0 ? Math.round(total / item.areaM2) : total;
    setDoorUnitM2Drafts((prev) => ({ ...prev, [id]: String(unitM2) }));
  };

  const setAccessoryDraft = (positionId: number, digits: string) => {
    setAccDrafts((prev) => ({ ...prev, [positionId]: digits }));
  };

  // --- Batch Actions ---

  const applyBatchUnitPrice = (
    targetItems: QuotationDoorItemSnapshot[],
    unitPriceM2: number,
  ) => {
    const eligibleItems = targetItems.filter((item) => item.fulfillmentType !== 'outsourced');
    if (unitPriceM2 <= 0 || eligibleItems.length === 0) return;
    const digits = String(unitPriceM2);

    if (isSeparated) {
      setDoorUnitM2Drafts((prev) => {
        const next = { ...prev };
        eligibleItems.forEach((item) => {
          next[item.positionId] = digits;
        });
        return next;
      });
      setDoorTotalDrafts((prev) => {
        const next = { ...prev };
        eligibleItems.forEach((item) => {
          next[item.positionId] = String(Math.round(unitPriceM2 * (item.areaM2 || 0)));
        });
        return next;
      });
    } else {
      setUnitPriceM2Drafts((prev) => {
        const next = { ...prev };
        eligibleItems.forEach((item) => {
          next[item.positionId] = digits;
        });
        return next;
      });
      setTotalDrafts((prev) => {
        const next = { ...prev };
        eligibleItems.forEach((item) => {
          next[item.positionId] = String(Math.round(unitPriceM2 * (item.areaM2 || 0)));
        });
        return next;
      });
    }
  };

  const revertAllToSuggested = () => {
    if (isSeparated) {
      setDoorUnitM2Drafts((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          next[item.positionId] = '';
        });
        return next;
      });
      setDoorTotalDrafts((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          next[item.positionId] = '';
        });
        return next;
      });
      setAccDrafts((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          next[item.positionId] = '';
        });
        return next;
      });
    } else {
      setUnitPriceM2Drafts((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          next[item.positionId] = '';
        });
        return next;
      });
      setTotalDrafts((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          next[item.positionId] = '';
        });
        return next;
      });
    }
  };

  // --- Thu thập thay đổi (hàm thuần trong utils/quotation-price-drafts.ts) ---

  const changes = useMemo(
    () => collectPriceChanges(items, isSeparated, { totalDrafts, doorTotalDrafts, accDrafts }),
    [items, isSeparated, totalDrafts, doorTotalDrafts, accDrafts],
  );

  const changedCount =
    Object.keys(changes.changedPrices).length +
    Object.keys(changes.separatedOverrides).length +
    changes.clearedIds.size;

  const hasAnyManual = useMemo(() => {
    const hasSavedManual = items.some((item) =>
      isSeparated ? isSeparatedManual(item) : item.isManuallyEdited,
    );
    return hasSavedManual || changedCount > 0;
  }, [items, isSeparated, changedCount]);

  const buildPayload = (): ProjectQuotationUpdatePayload =>
    buildPricePayload(items, isSeparated, changes);

  return {
    unitPriceM2Drafts,
    totalDrafts,
    doorUnitM2Drafts,
    doorTotalDrafts,
    accDrafts,
    setUnitPriceM2Draft,
    setTotalPriceDraft,
    setDoorUnitPriceM2Draft,
    setDoorTotalPriceDraft,
    setAccessoryDraft,
    applyBatchUnitPrice,
    revertAllToSuggested,
    resetDrafts,
    getUnitPriceM2Live,
    getDoorUnitPriceM2Live,
    getDoorLive,
    getExtraGlassLive,
    getAccessoryLive,
    getTotalLive,
    isBelowCostLive,
    isManualLive,
    hasAnyManual,
    changedCount,
    buildPayload,
  };
}
