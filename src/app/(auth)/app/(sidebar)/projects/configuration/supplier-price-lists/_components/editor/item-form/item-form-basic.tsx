'use client';

import { Input, Textarea } from '@/components';
import { DrawerSection, Select } from '@/components-remake';
import { PRICE_ITEM_CATEGORY_OPTIONS, PRICE_ITEM_KIND_MAP, SUPPLIER_PRODUCT_TYPE_OPTIONS } from '@/config';
import type { PriceItemCategory, PriceItemKind, SupplierPriceItem, SupplierProductType } from '@/types';

export interface ItemSectionProps {
  item: SupplierPriceItem;
  /** Sửa trường nhập tự do (mã, tên, số...) */
  onChange: (patch: Partial<SupplierPriceItem>) => void;
  /** Đổi một lựa chọn ảnh hưởng luật hợp lệ (loại, đơn vị, trục, biến thể, cách áp dụng): kèm dọn trường không còn hợp lệ */
  onRuleChange: (patch: Partial<SupplierPriceItem>) => void;
}

const KIND_OPTIONS = (Object.keys(PRICE_ITEM_KIND_MAP) as PriceItemKind[]).map((value) => ({ value, label: PRICE_ITEM_KIND_MAP[value] }));
// Phần đầu: mã, tên, loại, loại sản phẩm / nhóm phát sinh, ghi chú
export function ItemFormBasic({ item, onChange, onRuleChange }: ItemSectionProps) {
  const isBase = item.kind === 'base';
  return (
    <DrawerSection title="Thông tin chung">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label="Mã mục *" value={item.code} maxLength={60} onChange={(e) => onChange({ code: e.target.value.trim() })} placeholder="VD: BASE-STD" />
        <Select
          side
          label="Loại *"
          value={item.kind}
          options={KIND_OPTIONS}
          onChange={(v) => {
            const kind = v as PriceItemKind;
            onRuleChange({
              kind,
              category: kind === 'surcharge' ? (item.category ?? 'other') : null,
              productType: kind === 'base' ? (item.productType ?? 'single') : item.productType,
            });
          }}
        />
        <div className="md:col-span-2">
          <Input label="Tên mục *" value={item.name} maxLength={255} onChange={(e) => onChange({ name: e.target.value })} />
        </div>
        {isBase ? (
          <Select
            side
            label="Loại sản phẩm *"
            value={item.productType ?? ''}
            options={SUPPLIER_PRODUCT_TYPE_OPTIONS}
            onChange={(v) => onChange({ productType: (v || null) as SupplierProductType | null })}
          />
        ) : (
          <>
            <Select
              side
              label="Nhóm phát sinh *"
              value={item.category ?? ''}
              options={PRICE_ITEM_CATEGORY_OPTIONS}
              onChange={(v) => onChange({ category: (v || null) as PriceItemCategory | null })}
            />
            <Select
              side
              label="Chỉ áp cho loại sản phẩm"
              value={item.productType ?? ''}
              options={SUPPLIER_PRODUCT_TYPE_OPTIONS}
              clearLabel="Mọi loại sản phẩm"
              onChange={(v) => onChange({ productType: (v || null) as SupplierProductType | null })}
            />
          </>
        )}
        <div className="md:col-span-2">
          <Textarea label="Ghi chú" fullWidth rows={2} value={item.note ?? ''} onChange={(e) => onChange({ note: e.target.value || null })} />
        </div>
      </div>
    </DrawerSection>
  );
}
