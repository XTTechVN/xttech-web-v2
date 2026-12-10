'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components';
import { DrawerSection, IconAction, Select } from '@/components-remake';
import { PRICE_UNIT_OPTIONS } from '@/config';
import type { PriceUnit, SupplierPriceItem } from '@/types';
import type { ItemSectionProps } from './item-form-basic';
import { ItemFormMinimum } from './item-form-minimum';
import { addVariant, removeVariant, updateVariant } from './tier-utils';

// Sản phẩm cơ bản không tính theo mét dài (BE `BASE_UNIT_INVALID`); vẫn giữ lựa chọn đang có để hiện đúng giá trị
const unitOptions = (item: SupplierPriceItem) =>
  PRICE_UNIT_OPTIONS.filter((o) => item.kind !== 'base' || o.value !== 'meter' || item.unit === 'meter');

// Khối 2 "Tính theo gì": đơn vị, mức tối thiểu và các biến thể (lựa chọn) của mục. Trục tra giá chọn ngay ở ô góc bảng giá (khối 3)
export function ItemFormMeasure({ item, onChange, onRuleChange }: ItemSectionProps) {
  const isAuto = item.applyMode === 'auto';

  return (
    <DrawerSection title="2. Tính theo gì" hint="Đơn vị tính, mức tối thiểu và biến thể. Trục tra giá (cột / hàng) chọn ở ô góc của bảng giá bên dưới.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Select side label="Đơn vị tính" value={item.unit} options={unitOptions(item)} onChange={(v) => onRuleChange({ unit: v as PriceUnit })} />
          {item.kind === 'base' && item.unit === 'meter' && (
            <p className="mt-1 text-xs text-amber-800">Sản phẩm cơ bản không tính theo mét dài: hãy chọn đơn vị khác.</p>
          )}
        </div>
        <ItemFormMinimum item={item} onChange={onChange} />
        <div className="md:col-span-2">
          <Input
            label="Tên nhóm biến thể"
            value={item.variantLabel ?? ''}
            maxLength={60}
            placeholder="VD: Khung bao, Màu sắc"
            onChange={(e) => onChange({ variantLabel: e.target.value || null })}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <p className="text-xs font-semibold text-slate-700">Biến thể (mỗi biến thể có bảng giá riêng)</p>
        {item.variants.length === 0 && <p className="text-sm text-slate-500">Chưa có biến thể: mục dùng một bảng giá duy nhất.</p>}
        {item.variants.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label={`Mã biến thể ${i + 1}`}
              className="w-32 font-mono"
              value={v.key}
              maxLength={40}
              placeholder="Mã"
              onChange={(e) => onChange(updateVariant(item, i, { ...v, key: e.target.value.trim() }))}
            />
            <div className="min-w-0 flex-1">
              <Input
                aria-label={`Nhãn biến thể ${i + 1}`}
                value={v.label}
                maxLength={120}
                placeholder="Nhãn hiển thị"
                onChange={(e) => onChange(updateVariant(item, i, { ...v, label: e.target.value }))}
              />
            </div>
            <IconAction label={`Xóa biến thể ${i + 1}`} danger onClick={() => onRuleChange(removeVariant(item, i))}>
              <Trash2 size={16} />
            </IconAction>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onRuleChange(addVariant(item))}
          className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm font-medium text-primary md:hover:underline"
        >
          <Plus size={14} aria-hidden /> Thêm biến thể
        </button>
        {isAuto && <p className="text-xs text-slate-500">Khoản tự cộng không có biến thể và không tra theo chu vi: thêm biến thể hoặc chọn trục chu vi sẽ chuyển mục về &quot;Người dùng chọn&quot;.</p>}
      </div>
    </DrawerSection>
  );
}
