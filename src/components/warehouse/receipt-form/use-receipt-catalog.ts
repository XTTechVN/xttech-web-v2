'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getReceiptCatalog } from '@/actions';
import { useCan } from '@/hooks';
import type { WarehouseItem } from '@/types';
import { buildReceiptLibrary } from './library-rows';

export const RECEIPT_CATALOG_KEY = ['warehouse', 'receipt-catalog'] as const;

// Chỉ phiếu nhập mới tải và hiện thư viện
export function useReceiptCatalog(isImport: boolean, items: WarehouseItem[]) {
  const { can } = useCan();
  const enabled = isImport && can('warehouse_receipt:create');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: RECEIPT_CATALOG_KEY,
    queryFn: getReceiptCatalog,
    enabled,
  });
  const library = useMemo(() => (enabled && data ? buildReceiptLibrary(data, items) : undefined), [enabled, data, items]);

  return { library, loading: enabled && isLoading, error: enabled && isError && !data, retry: () => void refetch() };
}
