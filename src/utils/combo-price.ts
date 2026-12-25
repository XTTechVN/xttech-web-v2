interface ComboPriceItem {
  unitPrice?: number | null;
  quantity?: number | null;
}

/** Giá một bộ combo = tổng (đơn giá nhập hiện tại × số lượng) của các món. */
export function getComboTotalPrice(items?: readonly ComboPriceItem[] | null): number {
  return (items ?? []).reduce((sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 0), 0);
}
