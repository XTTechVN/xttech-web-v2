'use client';

import { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Button, ConfirmDelete, DrawerSection } from '@/components-remake';
import { PRICE_TIER_HINT } from '@/config';
import type { SupplierPriceItem } from '@/types';
import { ItemFormApplies } from './item-form-applies';
import { ItemFormAxes } from './item-form-axes';
import { ItemFormBasic } from './item-form-basic';
import { ItemFormLimits } from './item-form-limits';
import { MatrixGrid } from './matrix-grid';
import { replaceVariantTiers, tiersOfVariant } from './tier-utils';
import { VariantTabs } from './variant-tabs';

interface Props {
  item: SupplierPriceItem;
  /** Mọi mục phát sinh của bảng giá (lựa chọn cho phí khổ lớn / mục bắt buộc đi kèm) */
  surcharges: SupplierPriceItem[];
  /** NCC của bảng giá: nguồn danh sách mẫu cửa ở mục Phạm vi áp dụng */
  supplierId: number;
  readOnly: boolean;
  onChange: (patch: Partial<SupplierPriceItem>) => void;
  onBack: () => void;
  onDelete: () => void;
}

// Soạn một mục giá, chia 5 phần: cơ bản / trục + biến thể / giới hạn / phạm vi áp dụng / lưới giá.
// Thay đổi ghi thẳng vào bản nháp đang soạn (chưa lưu lên server cho đến khi bấm Lưu ở chân drawer)
export function ItemForm({ item, surcharges, supplierId, readOnly, onChange, onBack, onDelete }: Props) {
  const [active, setActive] = useState(0);
  const [confirming, setConfirming] = useState(false);

  const activeIndex = Math.min(active, Math.max(0, item.variants.length - 1));
  const variantKey = item.variants.length > 0 ? item.variants[activeIndex].key : null;
  const gridKey = `${activeIndex}|${variantKey ?? ''}|${item.xAxis ?? ''}|${item.yAxis ?? ''}|${item.variants.length}`;

  return (
    <div className="flex flex-col gap-1 pt-3">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={onBack}>
          Danh sách mục
        </Button>
        {!readOnly && (
          <Button variant="ghost" icon={<Trash2 size={16} />} iconOnly="mobile" className="text-red-600" onClick={() => setConfirming(true)}>
            Xóa mục
          </Button>
        )}
      </div>

      <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
        <ItemFormBasic item={item} onChange={onChange} />
        <ItemFormAxes item={item} onChange={onChange} />
        <ItemFormLimits item={item} onChange={onChange} surcharges={surcharges} />
        <ItemFormApplies item={item} onChange={onChange} supplierId={supplierId} />
        <DrawerSection title="Lưới giá" hint={PRICE_TIER_HINT}>
          <div className="flex flex-col gap-3">
            {item.variantLabel && item.variants.length > 1 && <p className="text-xs font-semibold text-slate-700">{item.variantLabel}</p>}
            <VariantTabs variants={item.variants} activeIndex={activeIndex} onChange={setActive} />
            <MatrixGrid
              key={gridKey}
              xAxis={item.xAxis}
              yAxis={item.yAxis}
              variantKey={variantKey}
              tiers={tiersOfVariant(item.tiers, variantKey)}
              readOnly={readOnly}
              onChange={(next) => onChange({ tiers: replaceVariantTiers(item.tiers, variantKey, next) })}
            />
          </div>
        </DrawerSection>
      </fieldset>

      <ConfirmDelete isOpen={confirming} title="Xóa mục giá" pending={false} onClose={() => setConfirming(false)} onConfirm={onDelete}>
        Xóa mục <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.code || item.name || 'chưa đặt tên'}</strong> cùng toàn bộ ô giá? Thay đổi chỉ có hiệu lực sau khi bấm Lưu.
      </ConfirmDelete>
    </div>
  );
}
