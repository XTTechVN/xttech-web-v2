import React from 'react';
import { PRICING_GROUP_MAP } from '@/config';
import type { DoorCalculateResponse, PricingGroup } from '@/types';
import { cn } from '@/utils/cn';

export const DOOR_MATERIAL_SCOPE_NOTE = 'Vật tư ke/phụ, chưa gồm nhôm, kính, gioăng tự động, nan';

/** Tổng của một khối lấy từ backend; FE không tự cộng. Đang tính hoặc chưa có kết quả thì hiện "Đang tính…" */
export const formatPricingTotal = (
  calcData: DoorCalculateResponse | null | undefined,
  isCalculating: boolean | undefined,
  group: PricingGroup,
): string => {
  const total = group === 'door_material' ? calcData?.totalDoorHardwarePrice : calcData?.totalSeparateAccessoryPrice;
  if (isCalculating || total === undefined) return 'Đang tính…';
  return `${total.toLocaleString('vi-VN')} đ`;
};

interface HardwarePricingTotalsProps {
  calcData: DoorCalculateResponse | null | undefined;
  isCalculating?: boolean;
  className?: string;
}

// Hai tổng giá vốn phụ kiện theo cách tính tiền, dùng ở chân tab phụ kiện và bảng bóc tách mẫu cửa
export const HardwarePricingTotals: React.FC<HardwarePricingTotalsProps> = ({ calcData, isCalculating, className }) => (
  <dl className={cn('flex flex-wrap items-center gap-2 text-xs', className)}>
    <div className="rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1" title={DOOR_MATERIAL_SCOPE_NOTE}>
      <dt className="inline text-slate-600">{PRICING_GROUP_MAP.door_material} (ke/phụ): </dt>
      <dd className="inline font-bold tabular-nums text-primary">
        {formatPricingTotal(calcData, isCalculating, 'door_material')}
      </dd>
    </div>
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
      <dt className="inline text-slate-600">{PRICING_GROUP_MAP.separate_accessory}: </dt>
      <dd className="inline font-bold tabular-nums text-slate-900">
        {formatPricingTotal(calcData, isCalculating, 'separate_accessory')}
      </dd>
    </div>
  </dl>
);
