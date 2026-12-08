'use client';

import React from 'react';
import { PRICING_GROUP_MAP } from '@/config';
import type { DoorCalculateResponse } from '@/types';
import { HardwareWarningsBanner } from './hardware-warnings-banner';
import { HardwarePricingBlock } from './hardware-pricing-block';
import { buildHardwarePricingRows } from './hardware-pricing-rows';
import { DOOR_MATERIAL_SCOPE_NOTE, formatPricingTotal } from './hardware-pricing-totals';

interface ResultsHardwareSectionProps {
  calcData: DoorCalculateResponse;
  isCalculating: boolean;
}

export const ResultsHardwareSection: React.FC<ResultsHardwareSectionProps> = ({ calcData, isCalculating }) => {
  const rows = buildHardwarePricingRows(calcData);

  return (
    <div className="space-y-5 text-xs">
      <HardwareWarningsBanner
        warnings={calcData.hardwareWarnings}
        fallbackUnconfigured={calcData.hasUnconfiguredJoints}
      />

      <HardwarePricingBlock
        title={PRICING_GROUP_MAP.door_material}
        description={`${DOOR_MATERIAL_SCOPE_NOTE}.`}
        total={formatPricingTotal(calcData, isCalculating, 'door_material')}
        rows={rows.filter((row) => row.group === 'door_material')}
        emptyText="Chưa có vật tư ke/phụ nào tính vào giá cửa."
      />

      <HardwarePricingBlock
        title={PRICING_GROUP_MAP.separate_accessory}
        total={formatPricingTotal(calcData, isCalculating, 'separate_accessory')}
        rows={rows.filter((row) => row.group === 'separate_accessory')}
        emptyText="Chưa có phụ kiện nào tính riêng."
      />
    </div>
  );
};
