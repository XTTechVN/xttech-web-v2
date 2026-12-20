'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAccessories, getBrandColors, getBrands, getProfileBars, getWarehouseItems } from '@/actions';
import { accessoryToCandidate, normalizeWarehouseCode, profileToCandidate } from '@/components/warehouse/utils/library-candidates';
import type { WarehouseItemType } from '@/types';
import { pickLibItem } from './library-batch-utils';

const STALE = 5 * 60 * 1000;

// Dữ liệu thư viện của form thêm mặt hàng; `lib` = đang chọn từ thư viện
export function useItemLibrary(lib: boolean, type: WarehouseItemType, sel: { brand: string; color: string }) {
  const existingItems = useQuery({
    queryKey: ['warehouse', 'items', 'codes-check'],
    queryFn: () => getWarehouseItems({ limit: 500 }),
    enabled: lib,
    staleTime: STALE,
  });
  const brands = useQuery({ queryKey: ['warehouse', 'lib', 'brands'], queryFn: () => getBrands({ limit: 100 }), enabled: lib && type === 'profile', staleTime: STALE });
  const accessories = useQuery({
    queryKey: ['warehouse', 'lib', 'accessories'],
    queryFn: () => getAccessories({ limit: 300 }),
    enabled: lib && type === 'accessory',
    staleTime: STALE,
  });
  const brand = pickLibItem(brands.data?.items, sel.brand);
  const profiles = useQuery({
    queryKey: ['warehouse', 'lib', 'profiles', brand?.id],
    queryFn: () => getProfileBars({ brandId: brand?.id, limit: 300 }),
    enabled: lib && type === 'profile' && !!brand,
    staleTime: STALE,
  });
  const colors = useQuery({
    queryKey: ['warehouse', 'lib', 'colors', brand?.id],
    queryFn: () => getBrandColors({ brandId: brand?.id, limit: 50 }),
    enabled: lib && type === 'profile' && !!brand,
    staleTime: STALE,
  });
  const color = pickLibItem(colors.data?.items, sel.color, (c) => c.isDefault);

  const existingCodes = useMemo(
    () => new Set((existingItems.data?.items ?? []).map((it) => normalizeWarehouseCode(it.itemCode))),
    [existingItems.data],
  );

  const candidates = useMemo(() => {
    if (!lib) return [];
    if (type === 'profile') return (profiles.data?.items ?? []).map((p) => profileToCandidate(p, brand, color));
    return (accessories.data?.items ?? []).map(accessoryToCandidate);
  }, [lib, type, profiles.data, accessories.data, brand, color]);

  return { brands, brand, colors, color, profiles, accessories, existingCodes, candidates };
}
