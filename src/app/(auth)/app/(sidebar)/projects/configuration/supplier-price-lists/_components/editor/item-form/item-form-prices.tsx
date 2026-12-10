'use client';

import { useState } from 'react';
import { ListOrdered } from 'lucide-react';
import { Button, DrawerSection } from '@/components-remake';
import { getPriceUnitLabel } from '@/config';
import type { PriceAxis, SupplierPriceItem } from '@/types';
import { AxisToolbar } from './axis-toolbar';
import { MatrixGrid } from './matrix-grid';
import { MatrixStepGenerator } from './matrix-step-generator';
import { clearAxisValues, replaceVariantTiers, tiersOfVariant } from './tier-utils';
import { VariantTabs } from './variant-tabs';

interface Props {
  item: SupplierPriceItem;
  readOnly: boolean;
  onChange: (patch: Partial<SupplierPriceItem>) => void;
  /** Đổi lựa chọn ảnh hưởng luật hợp lệ (trục): kèm dọn trường không còn hợp lệ */
  onRuleChange: (patch: Partial<SupplierPriceItem>) => void;
}

// Khối 3 "Bảng giá": thanh chọn trục (cột / hàng, đổi chỗ), tab biến thể, sinh bậc độ dày tường, bảng giá + chú thích một dòng
export function ItemFormPrices({ item, readOnly, onChange, onRuleChange }: Props) {
  const [active, setActive] = useState(0);
  const [generating, setGenerating] = useState(false);
  // Tăng sau mỗi lần sinh bậc để bảng (giữ trạng thái gõ cục bộ) nạp lại ô mới
  const [generation, setGeneration] = useState(0);

  const activeIndex = Math.min(active, Math.max(0, item.variants.length - 1));
  const variantKey = item.variants.length > 0 ? item.variants[activeIndex].key : null;
  const tiers = tiersOfVariant(item.tiers, variantKey);
  const wallAxis = item.xAxis === 'wall_thickness' ? 'x' : item.yAxis === 'wall_thickness' ? 'y' : null;
  const allowNegative = item.kind === 'surcharge';
  const gridKey = `${activeIndex}|${variantKey ?? ''}|${item.xAxis ?? ''}|${item.yAxis ?? ''}|${item.variants.length}|${generation}`;
  const setTiers = (next: SupplierPriceItem['tiers']) => onChange({ tiers: replaceVariantTiers(item.tiers, variantKey, next) });

  // Bỏ một trục thì ngưỡng của trục đó về null (như trước); chọn trục mới giữ nguyên ô giá
  const setAxis = (axis: 'x' | 'y', next: PriceAxis | null) => {
    if (axis === 'x') onRuleChange({ xAxis: next, tiers: next ? item.tiers : clearAxisValues(item.tiers, 'x') });
    else onRuleChange({ yAxis: next, tiers: next ? item.tiers : clearAxisValues(item.tiers, 'y') });
  };
  // Đổi chỗ cột và hàng: hoán đổi trục và ngưỡng X / Y của mọi ô (mọi biến thể), giá giữ nguyên
  const swapAxes = () =>
    onRuleChange({ xAxis: item.yAxis, yAxis: item.xAxis, tiers: item.tiers.map((t) => ({ ...t, xMax: t.yMax, yMax: t.xMax })) });

  const stepAction =
    wallAxis && !readOnly && !generating ? (
      <Button variant="ghost" icon={<ListOrdered size={16} />} onClick={() => setGenerating(true)}>
        Sinh bậc mỗi 10 mm
      </Button>
    ) : undefined;

  return (
    <DrawerSection title="3. Bảng giá" action={stepAction}>
      <AxisToolbar xAxis={item.xAxis} yAxis={item.yAxis} readOnly={readOnly} onAxisChange={setAxis} onSwap={swapAxes} />
      {item.variantLabel && item.variants.length > 1 && <p className="text-xs font-semibold text-slate-700">{item.variantLabel}</p>}
      <VariantTabs variants={item.variants} activeIndex={activeIndex} onChange={setActive} />
      {wallAxis && !readOnly && generating && (
        <MatrixStepGenerator
          key={`gen-${gridKey}`}
          axis={wallAxis}
          tiers={tiers}
          variantKey={variantKey}
          allowNegative={allowNegative}
          onClose={() => setGenerating(false)}
          onGenerate={(next) => {
            setTiers(next);
            setGenerating(false);
            setGeneration((g) => g + 1);
          }}
        />
      )}
      <MatrixGrid
        key={`grid-${gridKey}`}
        xAxis={item.xAxis}
        yAxis={item.yAxis}
        variantKey={variantKey}
        allowNegative={allowNegative}
        unitLabel={getPriceUnitLabel(item.unit).toLowerCase()}
        tiers={tiers}
        readOnly={readOnly}
        onChange={setTiers}
      />
    </DrawerSection>
  );
}
