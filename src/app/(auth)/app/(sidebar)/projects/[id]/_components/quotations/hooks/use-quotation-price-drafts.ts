'use client';

import { useMemo, useState } from 'react';
import type { ProjectQuotationUpdatePayload, QuotationDoorItemSnapshot } from '@/types';
import { isSeparatedManual } from '../utils/quotation-form-utils';

type DraftMap = Record<number, string>;

interface PriceChanges {
  changedPrices: Record<number, number>;
  clearedIds: Set<number>;
  separatedOverrides: Record<number, { total: number; acc: number }>;
}

export const getSuggestedUnitPriceM2 = (item: QuotationDoorItemSnapshot): number => {
  const area = item.areaM2 || 0;
  return area > 0 ? Math.round(item.suggestedPrice / area) : item.suggestedPrice;
};

export const getSavedUnitPriceM2 = (item: QuotationDoorItemSnapshot): number => {
  const area = item.areaM2 || 0;
  return area > 0 ? Math.round(item.sellingPrice / area) : item.sellingPrice;
};

export const getSuggestedDoorUnitPriceM2 = (item: QuotationDoorItemSnapshot): number => {
  const area = item.areaM2 || 0;
  return area > 0 ? Math.round(item.doorOnlySuggestedPrice / area) : item.doorOnlySuggestedPrice;
};

export const getSavedDoorUnitPriceM2 = (item: QuotationDoorItemSnapshot): number => {
  const area = item.areaM2 || 0;
  return area > 0 ? Math.round(item.doorOnlySellingPrice / area) : item.doorOnlySellingPrice;
};

/**
 * Quản lý giá bán linh hoạt 2 chiều (Đơn giá đ/m² <-> Thành tiền đ)
 * Hỗ trợ áp dụng hàng loạt và chuẩn hóa cho cả 2 chế độ báo giá.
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

  const getDoorLive = (item: QuotationDoorItemSnapshot): number => {
    const draft = doorTotalDrafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return item.doorOnlySuggestedPrice;
    return isSeparatedManual(item) ? item.doorOnlySellingPrice : item.doorOnlySuggestedPrice;
  };

  const getAccessoryLive = (item: QuotationDoorItemSnapshot): number => {
    if (item.fulfillmentType === 'outsourced') return 0;
    const draft = accDrafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return item.accessorySuggestedPrice;
    return isSeparatedManual(item) ? item.accessorySellingPrice : item.accessorySuggestedPrice;
  };

  const getExtraGlassLive = (
    item: QuotationDoorItemSnapshot,
    hasDraft: boolean =
      doorTotalDrafts[item.positionId] !== undefined || accDrafts[item.positionId] !== undefined,
  ): number => {
    if (item.fulfillmentType === 'outsourced') return 0;
    if (hasDraft) return item.extraGlassSuggestedPrice ?? 0;
    return isSeparatedManual(item)
      ? (item.extraGlassSellingPrice ?? 0)
      : (item.extraGlassSuggestedPrice ?? 0);
  };

  const getTotalLive = (item: QuotationDoorItemSnapshot): number => {
    if (isSeparated) {
      const id = item.positionId;
      const hasDraft = doorTotalDrafts[id] !== undefined || accDrafts[id] !== undefined;
      return getDoorLive(item) + getExtraGlassLive(item, hasDraft) + getAccessoryLive(item);
    }
    const draft = totalDrafts[item.positionId];
    if (draft !== undefined && draft !== '') return Number(draft);
    if (draft === '') return item.suggestedPrice;
    return item.isManuallyEdited ? item.sellingPrice : item.suggestedPrice;
  };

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

  // --- Thu thập thay đổi ---

  const collectSeparatedChange = (item: QuotationDoorItemSnapshot, changes: PriceChanges) => {
    const id = item.positionId;
    const isOutsourced = item.fulfillmentType === 'outsourced';
    if (doorTotalDrafts[id] === undefined && (isOutsourced || accDrafts[id] === undefined)) return;
    const door = getDoorLive(item);
    const acc = isOutsourced ? 0 : getAccessoryLive(item);
    const extraGlassTarget = isOutsourced ? 0 : (item.extraGlassSuggestedPrice ?? 0);
    const isBackToSuggested =
      door === item.doorOnlySuggestedPrice &&
      (isOutsourced || acc === item.accessorySuggestedPrice);
    const isUnchangedManual =
      isSeparatedManual(item) &&
      door === item.doorOnlySellingPrice &&
      (isOutsourced || acc === item.accessorySellingPrice) &&
      extraGlassTarget === (item.extraGlassSellingPrice ?? 0);

    if (isBackToSuggested) {
      if (isSeparatedManual(item)) changes.clearedIds.add(id);
    } else if (!isUnchangedManual) {
      changes.separatedOverrides[id] = { total: door + extraGlassTarget + acc, acc };
    }
  };

  const collectCombinedChange = (item: QuotationDoorItemSnapshot, changes: PriceChanges) => {
    const id = item.positionId;
    const raw = totalDrafts[id];
    if (raw === undefined) return;
    if (raw === '') {
      if (item.isManuallyEdited) changes.clearedIds.add(id);
      return;
    }
    const value = Number(raw);
    const current = item.isManuallyEdited ? item.sellingPrice : undefined;
    if (Number.isFinite(value) && value >= 0 && value !== current) {
      changes.changedPrices[id] = value;
    }
  };

  const changes = useMemo<PriceChanges>(() => {
    const result: PriceChanges = { changedPrices: {}, clearedIds: new Set(), separatedOverrides: {} };
    items.forEach((item) =>
      isSeparated ? collectSeparatedChange(item, result) : collectCombinedChange(item, result),
    );
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, isSeparated, totalDrafts, doorTotalDrafts, accDrafts]);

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

  const buildPayload = (): ProjectQuotationUpdatePayload => {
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
        manual[id] = item.sellingPrice;
        manualAccessory[id] = isOutsourced ? 0 : item.accessorySellingPrice;
      } else if (!isSeparated && changes.changedPrices[id] !== undefined) {
        manual[id] = changes.changedPrices[id];
      } else if (!isSeparated && item.isManuallyEdited) {
        manual[id] = item.sellingPrice;
      }
    });
    return {
      customSellingPrices: manual,
      customAccessoryPrices: isSeparated ? manualAccessory : undefined,
    };
  };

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
