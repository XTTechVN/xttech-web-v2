'use client';

import React, { useMemo, useState } from 'react';
import type { ProjectFloor, ProjectQuotationPreviewResponse, ProjectQuotationSaveLock } from '@/types';
import type { useQuotationForm } from '../hooks/use-quotation-form';
import { BRAND_TOTAL_TAB, brandSummaryToResult } from '../utils/quotation-brand-utils';
import { BrandPricingSection, QuotationPricingFields } from './pricing-config';
import { QuotationGeneralPanel } from './quotation-general-panel';
import { QuotationPreviewPanel } from './quotation-preview-panel';

interface QuotationConfigTabProps {
  form: ReturnType<typeof useQuotationForm>;
  floors: ProjectFloor[];
  /** Khóa chỉnh sửa toàn bộ form (báo giá khóa hoặc thiếu quyền) */
  isReadOnly: boolean;
  /** Báo giá hiện hành đã duyệt/khóa: không đổi được cách cấu thành giá */
  isScopeLocked: boolean;
  canViewFullCost: boolean;
  saveLabel: string;
  isSaving: boolean;
  canSave: boolean;
  isSaveDisabled: boolean;
  saveLock?: ProjectQuotationSaveLock;
  onSave: () => void;
}

export function QuotationConfigTab({
  form,
  floors,
  isReadOnly,
  isScopeLocked,
  canViewFullCost,
  saveLabel,
  isSaving,
  canSave,
  isSaveDisabled,
  saveLock,
  onSave,
}: QuotationConfigTabProps) {
  const [selectedKey, setSelectedKey] = useState('');
  const isByBrand = form.priceScope === 'by_brand';
  const summaries = useMemo(() => form.previewResult?.brandSummaries ?? [], [form.previewResult]);

  // Tab mặc định là hãng đầu tiên; hãng đang xem biến mất (hết cửa) thì quay về hãng đầu
  const activeKey =
    selectedKey === BRAND_TOTAL_TAB || summaries.some((s) => s.brandKey === selectedKey)
      ? selectedKey
      : (summaries[0]?.brandKey ?? BRAND_TOTAL_TAB);

  const activeSummary = summaries.find((s) => s.brandKey === activeKey);
  const panelResult = useMemo<ProjectQuotationPreviewResponse | undefined>(
    () =>
      isByBrand && activeSummary && form.previewResult
        ? brandSummaryToResult(activeSummary, form.previewResult)
        : form.previewResult,
    [isByBrand, activeSummary, form.previewResult],
  );
  const panelTitle =
    isByBrand && activeSummary
      ? `Kết quả tính thử: ${activeSummary.brandName}`
      : isByBrand
        ? 'Kết quả tính thử toàn báo giá'
        : undefined;

  return (
    <div className="space-y-4">
      <QuotationGeneralPanel
        config={form.config}
        patchConfig={form.patchConfig}
        toggleFloor={form.toggleFloor}
        name={form.name}
        onNameChange={form.setName}
        note={form.note}
        onNoteChange={form.setNote}
        floors={floors}
        isMissingFloors={form.isMissingFloors}
        isReadOnly={isReadOnly}
        priceScope={form.priceScope}
        onPriceScopeChange={form.setPriceScope}
        isScopeLocked={isScopeLocked}
        hasBrandConfigsToDiscard={form.hasBrandConfigsToDiscard}
      />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4 items-start">
        {isByBrand ? (
          <BrandPricingSection
            summaries={summaries}
            activeKey={activeKey}
            onChangeTab={setSelectedKey}
            getBrandConfig={form.getBrandConfig}
            patchBrandConfig={form.patchBrandConfig}
            total={form.previewResult}
            isReadOnly={isReadOnly}
            canEditCost={canViewFullCost}
          />
        ) : (
          <QuotationPricingFields
            config={form.config}
            patchConfig={form.patchConfig}
            isReadOnly={isReadOnly}
          />
        )}
        <QuotationPreviewPanel
          title={panelTitle}
          result={panelResult}
          isCalculating={form.isCalculating}
          isMissingFloors={form.isMissingFloors}
          saveLabel={saveLabel}
          isSaving={isSaving}
          canSave={canSave}
          isSaveDisabled={isSaveDisabled}
          saveLock={saveLock}
          onSave={onSave}
        />
      </div>
    </div>
  );
}
