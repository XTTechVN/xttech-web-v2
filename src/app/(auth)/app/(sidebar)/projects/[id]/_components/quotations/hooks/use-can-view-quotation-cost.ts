'use client';

import { useCan } from '@/hooks';

/**
 * Quyền xem đủ giá vốn, lãi và bóc tách vật tư của báo giá (khớp điều kiện BE): create hoặc update.
 * Chỉ có quyền duyệt thì không được xem.
 */
export function useCanViewQuotationCost(): boolean {
  const { can } = useCan();
  return can('quotation:create') || can('quotation:update');
}
