import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { calculateSupplierPrice } from '@/actions';
import useDebounce from '@/hooks/use-debounce';
import type { PriceCalcRequest, PriceSelection, SupplierProductType } from '@/types';

interface Params {
  priceListId: number | null;
  widthMm: number;
  heightMm: number;
  supplierDoorId?: number | null;
  productType?: SupplierProductType | null;
  baseItemCode?: string | null;
  /** Độ dày tường (mm); chỉ gửi khi bảng giá cần */
  wallThicknessMm?: number | null;
  selections: PriceSelection[];
  enabled?: boolean;
}

export const QUOTE_DEBOUNCE_MS = 300;

// Tính giá vốn qua POST /calculate (debounce 300 ms). FE không tự cộng/nhân bất kỳ khoản nào
export function useSupplierPriceQuote({
  priceListId,
  widthMm,
  heightMm,
  supplierDoorId,
  productType,
  baseItemCode,
  wallThicknessMm,
  selections,
  enabled = true,
}: Params) {
  const request = useMemo<PriceCalcRequest>(
    () => ({
      widthMm,
      heightMm,
      supplierDoorId: supplierDoorId ?? null,
      productType: productType ?? null,
      baseItemCode: baseItemCode ?? null,
      wallThicknessMm: wallThicknessMm ?? null,
      selections,
    }),
    [widthMm, heightMm, supplierDoorId, productType, baseItemCode, wallThicknessMm, selections],
  );
  const debounced = useDebounce(request, QUOTE_DEBOUNCE_MS);
  const ready = enabled && priceListId !== null && debounced.widthMm > 0 && debounced.heightMm > 0;

  return useQuery({
    queryKey: ['supplier-price-quote', priceListId, debounced],
    queryFn: () => calculateSupplierPrice(priceListId as number, debounced),
    enabled: ready,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
