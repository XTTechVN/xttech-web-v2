import type { QuotationProfileStatItem } from '@/types';

/** Giá vốn kho bình quân theo đúng đơn vị của `pricingMode` (đ/kg | đ/cây | đ/m) */
export function warehouseAvgCost(item: QuotationProfileStatItem): number | null {
  if (item.pricingMode === 'by_weight') return item.warehouseAvgCostPerKg;
  if (item.pricingMode === 'fixed_per_bar') return item.warehouseAvgCostPerBar;
  if (item.warehouseAvgCostPerBar === null || item.barLengthM <= 0) return null;
  return Math.round(item.warehouseAvgCostPerBar / item.barLengthM);
}
