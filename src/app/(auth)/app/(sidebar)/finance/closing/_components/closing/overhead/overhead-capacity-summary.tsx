'use client';

import React from 'react';
import { LedgerSummary } from '@/components/finance/shared';
import { OVERHEAD_CAPACITY_LABEL } from '@/config/finance-overhead';
import type { OverheadCapacityFigures } from '@/types';
import { formatCurrency } from '@/utils';
import { formatCapacityPercent } from '@/utils/finance';

/** Số liệu công suất bình thường của bản xem trước; chỉ hiện khi đã bật */
export function OverheadCapacitySummary({ figures }: { figures: OverheadCapacityFigures }) {
  if (figures.normalCapacityBase == null) return null;
  return (
    <section className="space-y-1" aria-label="Công suất bình thường">
      <LedgerSummary
        className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        items={[
          { label: OVERHEAD_CAPACITY_LABEL.normal, value: formatCurrency(figures.normalCapacityBase) },
          { label: OVERHEAD_CAPACITY_LABEL.actual, value: formatCurrency(figures.capacityActualBase ?? 0) },
          { label: OVERHEAD_CAPACITY_LABEL.utilization, value: formatCapacityPercent(figures.capacityUtilizationPercent) },
          {
            label: OVERHEAD_CAPACITY_LABEL.unabsorbed,
            value: formatCurrency(figures.fixedUnabsorbedToCogs),
            valueClassName: 'text-amber-700',
          },
        ]}
      />
      {(figures.capacityUtilizationPercent ?? 0) > 100 && (
        <p className="text-xs text-slate-500">Thực tế vượt công suất bình thường: phân bổ hết, không hoàn nhập.</p>
      )}
    </section>
  );
}
