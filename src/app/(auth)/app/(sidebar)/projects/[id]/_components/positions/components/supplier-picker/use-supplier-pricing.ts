import { useMemo, useState } from 'react';
import { isItemApplicable, useActivePriceCatalog, useSupplierPriceQuote, withRequiredAddons } from '@/components/supplier-price';
import type { PriceSelection, SupplierDoor, SupplierPricingInput } from '@/types';

interface Params {
  supplierId: number | null;
  door: SupplierDoor | null;
  widthMm: number;
  heightMm: number;
}

interface Choice {
  /** Khóa theo NCC + mẫu cửa: đổi một trong hai thì lựa chọn cũ không còn hiệu lực */
  scope: string;
  baseItemCode: string;
  selections: PriceSelection[];
  manualCost: string | null;
}

const EMPTY: Omit<Choice, 'scope'> = { baseItemCode: '', selections: [], manualCost: null };

/** Giá trị nhập tay hợp lệ (số >= 0), rỗng/không phải số = chưa nhập */
export function parseManualCost(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const n = Number(raw.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : null;
}

// Trạng thái chọn giá vốn NCC khi thêm cửa: catalog bảng giá active + lựa chọn + giá Backend tính + giá nhập tay.
// FE chỉ gửi lựa chọn; mọi phép cộng/nhân do Backend (`/calculate`) thực hiện
export function useSupplierPricing({ supplierId, door, widthMm, heightMm }: Params) {
  const scope = `${supplierId ?? ''}:${door?.id ?? ''}`;
  const [choice, setChoice] = useState<Choice>({ scope, ...EMPTY });
  const current = choice.scope === scope ? choice : { scope, ...EMPTY };

  const catalogQuery = useActivePriceCatalog(supplierId);
  const catalog = catalogQuery.data ?? null;
  const items = useMemo(() => catalog?.items ?? [], [catalog]);
  const productType = door?.productType ?? null;
  const bases = useMemo(
    () =>
      items.filter(
        (i) => i.kind === 'base' && (!productType || !i.productType || i.productType === productType) && isItemApplicable(i, door?.code),
      ),
    [items, productType, door?.code],
  );
  const baseItem = bases.find((b) => b.code === current.baseItemCode) ?? null;

  const update = (patch: Partial<Omit<Choice, 'scope'>>) => setChoice({ ...current, ...patch });
  const priceListId = catalog?.priceList.id ?? null;

  const quote = useSupplierPriceQuote({
    priceListId,
    widthMm,
    heightMm,
    supplierDoorId: door?.id ?? null,
    productType,
    baseItemCode: current.baseItemCode || null,
    selections: current.selections,
  });

  const supplierPricing: SupplierPricingInput | null = priceListId
    ? { priceListId, baseItemCode: current.baseItemCode || null, selections: current.selections }
    : null;

  return {
    catalog,
    isLoadingCatalog: catalogQuery.isLoading,
    items,
    bases,
    baseItem,
    baseItemCode: current.baseItemCode,
    selections: current.selections,
    manualCost: current.manualCost,
    manualCostValue: parseManualCost(current.manualCost),
    quote: quote.data ?? null,
    isQuoting: quote.isFetching,
    quoteError: quote.error,
    supplierPricing,
    setBaseItemCode: (code: string) =>
      update({ baseItemCode: code, selections: withRequiredAddons(bases.find((b) => b.code === code), items, current.selections) }),
    setSelections: (selections: PriceSelection[]) => update({ selections }),
    setManualCost: (manualCost: string | null) => update({ manualCost }),
  };
}

export type SupplierPricingState = ReturnType<typeof useSupplierPricing>;
