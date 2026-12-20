import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { PROFILE_PRICING_UNIT_SUFFIX_MAP } from '@/config';
import type { QuotationProfileStatItem } from '@/types';
import { cn } from '@/utils/cn';
import { warehouseAvgCost } from '../utils/warehouse-cost';

export function WarehouseCostCell({ item }: { item: QuotationProfileStatItem }) {
  const cost = warehouseAvgCost(item);
  if (cost === null) return <span className="text-slate-400">—</span>;

  return (
    <div className={cn(item.hasCostWarning && 'font-semibold text-amber-700')}>
      <div className="flex items-center justify-end gap-1">
        {item.hasCostWarning && <AlertTriangle size={13} aria-label="Giá vốn kho cao hơn giá danh mục" />}
        <span>
          {cost.toLocaleString('vi-VN')} {PROFILE_PRICING_UNIT_SUFFIX_MAP[item.pricingMode]}
        </span>
      </div>
      {item.costVariancePct !== null && (
        <div className="text-xs">
          {item.costVariancePct > 0 ? '+' : ''}
          {item.costVariancePct.toLocaleString('vi-VN')}%
        </div>
      )}
    </div>
  );
}
