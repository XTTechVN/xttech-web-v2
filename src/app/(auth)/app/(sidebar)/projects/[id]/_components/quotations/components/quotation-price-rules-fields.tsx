'use client';

import React from 'react';
import { CurrencyInput, Input, Switch } from '@/components';
import type { ProjectQuotationPreviewRequest } from '@/types';
import { PriceRulesHelpTooltip } from './quotation-price-rules-help';
import { Hint } from './quotation-primitives';

interface PriceRulesFieldsProps {
  config: ProjectQuotationPreviewRequest;
  patchConfig: (patch: Partial<ProjectQuotationPreviewRequest>) => void;
  isReadOnly: boolean;
}

interface MultiplierInputProps {
  label: string;
  value: number;
  disabled: boolean;
  onCommit: (value: number) => void;
}

// Giữ chữ đang gõ trong ô; chỉ gửi lên khi là số >= 1 (backend trả 422 nếu < 1), rời ô thì hiện lại giá trị hợp lệ
function MultiplierInput({ label, value, disabled, onCommit }: MultiplierInputProps) {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <Input
      type="number"
      label={label}
      min={1}
      step={0.05}
      disabled={disabled}
      value={draft ?? String(value)}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        const num = Number(text);
        if (text !== '' && Number.isFinite(num) && num >= 1) onCommit(num);
      }}
      onBlur={() => setDraft(null)}
      fullWidth
    />
  );
}

export function PriceRulesFields({ config, patchConfig, isReadOnly }: PriceRulesFieldsProps) {
  const enabled = config.usePriceRules ?? false;
  const threshold = config.accessoryPriceThreshold ?? 0;
  const below = config.accessoryMultiplierBelow ?? 1;
  const above = config.accessoryMultiplierAbove ?? 1;
  const supplier = config.supplierMultiplier ?? 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-700 select-none">
            Tính giá riêng cho phụ kiện và cửa nhà cung cấp
          </span>
          <PriceRulesHelpTooltip
            threshold={threshold}
            below={below}
            above={above}
            supplier={supplier}
          />
        </div>
        <Switch
          aria-label="Bật tính giá riêng cho phụ kiện và cửa nhà cung cấp"
          checked={enabled}
          disabled={isReadOnly}
          onChange={(e) => patchConfig({ usePriceRules: e.target.checked })}
        />
      </div>

      {enabled ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CurrencyInput
            label="Mốc phụ kiện (đ)"
            fullWidth
            disabled={isReadOnly}
            value={threshold}
            onChange={(v) => patchConfig({ accessoryPriceThreshold: v })}
          />
          <MultiplierInput
            label="Phụ kiện dưới mốc: nhân"
            disabled={isReadOnly}
            value={below}
            onCommit={(v) => patchConfig({ accessoryMultiplierBelow: v })}
          />
          <MultiplierInput
            label="Phụ kiện từ mốc trở lên: nhân"
            disabled={isReadOnly}
            value={above}
            onCommit={(v) => patchConfig({ accessoryMultiplierAbove: v })}
          />
          <MultiplierInput
            label="Cửa nhà cung cấp: nhân"
            disabled={isReadOnly}
            value={supplier}
            onCommit={(v) => patchConfig({ supplierMultiplier: v })}
          />
        </div>
      ) : (
        <Hint>Đang tắt: giá gợi ý tính theo mức lãi chung ở trên.</Hint>
      )}
    </div>
  );
}
