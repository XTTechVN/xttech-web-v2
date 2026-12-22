'use client';

import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Skeleton, Tabs } from '@/components';
import type {
  BrandKey,
  BrandPricingConfig,
  BrandPricingSummary,
  ProjectQuotationPreviewResponse,
} from '@/types';
import { BRAND_TOTAL_TAB } from '../../utils/quotation-brand-utils';
import { BrandTotalSummary } from './brand-total-summary';
import { QuotationPricingFields } from './quotation-pricing-fields';

interface BrandPricingSectionProps {
  summaries: BrandPricingSummary[];
  /** Khóa tab đang xem: một brandKey hoặc BRAND_TOTAL_TAB */
  activeKey: string;
  onChangeTab: (key: string) => void;
  getBrandConfig: (key: BrandKey) => BrandPricingConfig;
  patchBrandConfig: (key: BrandKey, patch: Partial<BrandPricingConfig>) => void;
  total?: ProjectQuotationPreviewResponse;
  isReadOnly: boolean;
  canEditCost: boolean;
}

/**
 * Cấu thành giá theo hãng: mỗi hãng một tab dùng chung một form (không remount khi đổi hãng),
 * thêm tab Tổng hợp. Khung có chiều cao tối thiểu cố định để đổi tab không làm trang nhảy.
 */
export function BrandPricingSection({
  summaries,
  activeKey,
  onChangeTab,
  getBrandConfig,
  patchBrandConfig,
  total,
  isReadOnly,
  canEditCost,
}: BrandPricingSectionProps) {
  const tabs = useMemo(
    () => [
      ...summaries.map((s) => ({
        value: s.brandKey,
        label: `${s.brandName} (${s.positionCount})`,
        icon: s.isLoss ? <AlertTriangle size={13} className="text-red-500" /> : undefined,
      })),
      { value: BRAND_TOTAL_TAB, label: 'Tổng hợp' },
    ],
    [summaries],
  );

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeKey} onChange={onChangeTab} variant="pill" size="sm" className="w-max min-w-full gap-1" />
      </div>
      <div className="min-h-[36rem]">
        {summaries.length === 0 ? (
          <div className="space-y-3">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : activeKey === BRAND_TOTAL_TAB ? (
          <BrandTotalSummary summaries={summaries} total={total} />
        ) : (
          <QuotationPricingFields
            config={getBrandConfig(activeKey)}
            patchConfig={(patch) => patchBrandConfig(activeKey, patch)}
            isReadOnly={isReadOnly}
            canEditCost={canEditCost}
          />
        )}
      </div>
    </div>
  );
}
