'use client';

import { useEffect, useMemo, useState } from 'react';
import type {
  BrandKey,
  BrandPricingConfig,
  ProjectQuotationDetail,
  ProjectQuotationPreviewRequest,
  ProjectQuotationUpdatePayload,
  QuotationPriceScope,
} from '@/types';
import {
  buildConfigFromQuotation,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_QUOTATION_NAME,
} from '../utils/quotation-form-utils';
import { buildNewBrandConfig } from '../utils/quotation-brand-utils';
import { useQuotationPreview } from './use-quotation-preview';

type BrandConfigMap = Record<BrandKey, BrandPricingConfig>;
const EMPTY_BRAND_CONFIGS: BrandConfigMap = {};

/**
 * Trạng thái form cấu thành giá (cả công trình hoặc theo từng hãng) + tính thử giá real-time.
 * Form luôn đồng bộ với báo giá hiện hành mỗi khi báo giá được lưu / đồng bộ.
 */
export function useQuotationForm(
  projectId: number,
  quotation: ProjectQuotationDetail | null,
  manualOverrides?: ProjectQuotationUpdatePayload,
  /** false: không gọi preview (BE trả 403 khi thiếu quyền create/update) */
  isPreviewAllowed = true,
) {
  const [config, setConfig] = useState<ProjectQuotationPreviewRequest>(DEFAULT_PRICING_CONFIG);
  const [name, setName] = useState(DEFAULT_QUOTATION_NAME);
  const [note, setNote] = useState('');
  const [priceScope, setPriceScope] = useState<QuotationPriceScope>('whole_project');
  const [brandConfigs, setBrandConfigs] = useState<BrandConfigMap>(EMPTY_BRAND_CONFIGS);

  const quotationId = quotation?.id;
  const quotationUpdatedAt = quotation?.updatedAt;

  useEffect(() => {
    if (!quotation) return;
    setConfig(buildConfigFromQuotation(quotation));
    setName(quotation.name);
    setNote(quotation.note ?? '');
    setPriceScope(quotation.priceScope);
    setBrandConfigs(quotation.brandConfigs ?? EMPTY_BRAND_CONFIGS);
    // Chỉ nạp lại khi báo giá đổi bản ghi hoặc vừa được lưu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotationId, quotationUpdatedAt]);

  const patchConfig = (patch: Partial<ProjectQuotationPreviewRequest>) =>
    setConfig((prev) => ({ ...prev, ...patch }));

  const toggleFloor = (floorId: number) => {
    const current = config.floorIds ?? [];
    patchConfig({
      floorIds: current.includes(floorId)
        ? current.filter((id) => id !== floorId)
        : [...current, floorId],
    });
  };

  const isMissingFloors = config.scopeType === 'by_floor' && !config.floorIds?.length;
  const request = useMemo<ProjectQuotationPreviewRequest>(
    () => ({
      ...config,
      ...manualOverrides,
      priceScope,
      brandConfigs: priceScope === 'by_brand' ? brandConfigs : null,
    }),
    [config, manualOverrides, priceScope, brandConfigs],
  );
  const { previewResult, isCalculating } = useQuotationPreview(
    projectId,
    request,
    isPreviewAllowed && !isMissingFloors,
  );

  // Hãng chưa chỉnh riêng: ưu tiên cấu hình BE đã dùng để tính, rồi mới tới mẫu hãng mới (chi phí khác = 0, khớp BE)
  const previewBrandConfigs = previewResult?.brandConfigs;
  const getBrandConfig = (key: BrandKey): BrandPricingConfig =>
    brandConfigs[key] ?? previewBrandConfigs?.[key] ?? buildNewBrandConfig(config);

  const patchBrandConfig = (key: BrandKey, patch: Partial<BrandPricingConfig>) =>
    setBrandConfigs((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? previewBrandConfigs?.[key] ?? buildNewBrandConfig(config)), ...patch },
    }));

  // Có cấu hình riêng từng hãng sẽ bị bỏ khi lưu ở chế độ cả công trình
  const hasBrandConfigsToDiscard =
    priceScope === 'whole_project' &&
    (Object.keys(brandConfigs).length > 0 || quotation?.priceScope === 'by_brand');

  return {
    config,
    patchConfig,
    toggleFloor,
    name,
    setName,
    note,
    setNote,
    priceScope,
    setPriceScope,
    brandConfigs,
    request,
    getBrandConfig,
    patchBrandConfig,
    hasBrandConfigsToDiscard,
    isMissingFloors,
    previewResult,
    isCalculating,
  };
}
