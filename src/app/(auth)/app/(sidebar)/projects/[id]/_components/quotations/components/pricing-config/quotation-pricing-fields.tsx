'use client';

import React from 'react';
import { CurrencyInput, Input, Select } from '@/components';
import { LABOR_CALC_UNIT_OPTIONS, PRICING_MODE_OPTIONS } from '@/config';
import type { BrandPricingConfig } from '@/types';
import { PriceRulesFields } from '../quotation-price-rules-fields';
import { Hint, PriceBlock, PricingModeHelpTooltip } from '../quotation-primitives';

interface QuotationPricingFieldsProps {
  /** Cấu hình cả báo giá hoặc cấu hình của một hãng (cùng bộ trường) */
  config: BrandPricingConfig;
  patchConfig: (patch: Partial<BrandPricingConfig>) => void;
  isReadOnly: boolean;
  /** false: ẩn đơn giá công, lãi, hệ số (người chỉ có quyền duyệt không được xem giá vốn) */
  canEditCost?: boolean;
}

type PercentField =
  | 'managementRatePercent'
  | 'markupPercent'
  | 'marginPercent'
  | 'discountPercent'
  | 'vatPercent';

/** Tiền công, chi phí khác, lãi / giảm giá / thuế, giá riêng phụ kiện: dùng chung cho cả công trình và từng hãng */
export function QuotationPricingFields({
  config,
  patchConfig,
  isReadOnly,
  canEditCost = true,
}: QuotationPricingFieldsProps) {
  const laborUnitLabel = config.laborCalcUnit === 'vnd_per_kg' ? 'đ/kg nhôm' : 'đ/m² cửa';

  const onPercentChange =
    (field: PercentField) => (e: React.ChangeEvent<HTMLInputElement>) =>
      patchConfig({ [field]: Number(e.target.value) });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {canEditCost && (
        <PriceBlock
          title="3. Tiền công thợ"
          description="Tiền trả cho thợ làm cửa, lắp đặt và vệ sinh sau khi lắp"
        >
          <Select
            label="Tính tiền công theo"
            fullWidth
            disabled={isReadOnly}
            value={config.laborCalcUnit}
            onChange={(e) =>
              patchConfig({ laborCalcUnit: e.target.value as 'vnd_per_m2' | 'vnd_per_kg' })
            }
            options={LABOR_CALC_UNIT_OPTIONS}
          />
          <div className="grid grid-cols-1 gap-4">
            <CurrencyInput
              label={`Làm cửa (${laborUnitLabel})`}
              fullWidth
              disabled={isReadOnly}
              value={config.laborProductionRate}
              onChange={(v) => patchConfig({ laborProductionRate: v })}
            />
            <CurrencyInput
              label={`Lắp đặt (${laborUnitLabel})`}
              fullWidth
              disabled={isReadOnly}
              value={config.laborInstallRate}
              onChange={(v) => patchConfig({ laborInstallRate: v })}
            />
            <CurrencyInput
              label={`Vệ sinh (${laborUnitLabel})`}
              fullWidth
              disabled={isReadOnly}
              value={config.laborCleanRate}
              onChange={(v) => patchConfig({ laborCleanRate: v })}
            />
          </div>
        </PriceBlock>
      )}

      <PriceBlock title="4. Chi phí khác" description="Các khoản ngoài vật tư và tiền công">
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-2">
            <CurrencyInput
              label="Chi phí phát sinh (đ)"
              fullWidth
              disabled={isReadOnly}
              value={config.otherCost}
              onChange={(v) => patchConfig({ otherCost: v })}
            />
            <Hint>Ví dụ: thuê xe cẩu, xăng xe, tiền vận chuyển đến công trình.</Hint>
          </div>
          <div className="space-y-2">
            <CurrencyInput
              label="Số tiền thu của khách cho khoản này (đ)"
              fullWidth
              disabled={isReadOnly}
              value={config.otherSellingPrice ?? ''}
              onChange={(v) => patchConfig({ otherSellingPrice: v || undefined })}
            />
            <Hint>Để trống nếu thu đúng bằng chi phí phát sinh.</Hint>
          </div>
          {canEditCost && (
            <div className="space-y-2">
              <Input
                type="number"
                label="Chi phí chung của xưởng (%)"
                disabled={isReadOnly}
                value={config.managementRatePercent}
                onChange={onPercentChange('managementRatePercent')}
                fullWidth
              />
              <Hint>
                Điện, nước, mặt bằng, quản lý... Phần % này được cộng thêm vào chi phí làm ra mỗi bộ cửa.
              </Hint>
            </div>
          )}
        </div>
      </PriceBlock>

      <PriceBlock
        title="5. Tiền lãi, giảm giá và thuế"
        description="Quyết định giá bán cho khách và khoản lãi bạn muốn có"
      >
        <div className="grid grid-cols-1 gap-4">
          {canEditCost && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-700 select-none">Cách tính giá bán</span>
                  <PricingModeHelpTooltip />
                </div>
                <Select
                  fullWidth
                  disabled={isReadOnly}
                  value={config.pricingMode}
                  onChange={(e) => patchConfig({ pricingMode: e.target.value as 'markup' | 'margin' })}
                  options={PRICING_MODE_OPTIONS}
                />
                <Hint>
                  {config.pricingMode === 'markup'
                    ? 'Ví dụ: chi phí 100 đồng, cộng 45% lãi -> giá bán 145 đồng.'
                    : 'Ví dụ: muốn lãi 30% trên giá bán -> giá bán = chi phí chia 0,7.'}
                </Hint>
              </div>
              {config.pricingMode === 'markup' ? (
                <Input
                  type="number"
                  label="% lãi cộng thêm vào chi phí"
                  disabled={isReadOnly}
                  value={config.markupPercent}
                  onChange={onPercentChange('markupPercent')}
                  fullWidth
                />
              ) : (
                <Input
                  type="number"
                  label="% lãi mong muốn trên giá bán"
                  disabled={isReadOnly}
                  value={config.marginPercent}
                  onChange={onPercentChange('marginPercent')}
                  fullWidth
                />
              )}
            </>
          )}
          <div className="space-y-2">
            <Input
              type="number"
              label="Giảm giá cho khách (%)"
              disabled={isReadOnly}
              value={config.discountPercent}
              onChange={onPercentChange('discountPercent')}
              fullWidth
            />
            <Hint>Phần giảm khi thương lượng với khách.</Hint>
          </div>
          <div className="space-y-2">
            <Input
              type="number"
              label="Thuế VAT (%)"
              disabled={isReadOnly}
              value={config.vatPercent}
              onChange={onPercentChange('vatPercent')}
              fullWidth
            />
            <Hint>Thuế giá trị gia tăng, thường là 10%.</Hint>
          </div>
        </div>
      </PriceBlock>

      {canEditCost && (
        <PriceBlock
          title="6. Giá riêng cho phụ kiện và cửa nhà cung cấp"
          description="Tùy chọn: nhân hệ số riêng thay cho mức lãi chung"
        >
          <PriceRulesFields config={config} patchConfig={patchConfig} isReadOnly={isReadOnly} />
        </PriceBlock>
      )}
    </div>
  );
}
