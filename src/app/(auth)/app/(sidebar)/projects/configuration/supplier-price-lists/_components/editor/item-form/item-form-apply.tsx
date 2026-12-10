'use client';

import { Input } from '@/components';
import { Chip, DrawerSection, Select } from '@/components-remake';
import { PRICE_APPLY_MODE_OPTIONS } from '@/config';
import type { SupplierPriceItem } from '@/types';
import type { ItemSectionProps } from './item-form-basic';
import { canAutoApply, canExclusiveGroup } from './item-rules';

interface Props extends ItemSectionProps {
  /** Các mục phát sinh khác trong bảng giá, làm lựa chọn cho phí khổ lớn / phụ kiện bắt buộc */
  surcharges: SupplierPriceItem[];
}

// Khối 4 "Tự cộng hay tự chọn": cách áp dụng (khoản phát sinh), nhóm loại trừ, phí khổ lớn, mục bắt buộc đi kèm
export function ItemFormApply({ item, onChange, onRuleChange, surcharges }: Props) {
  const isBase = item.kind === 'base';
  const others = surcharges.filter((s) => s.code && s.code !== item.code);
  // Khoản tự cộng không chọn làm phí khổ lớn, không làm mục bắt buộc đi kèm (BE `REQUIRED_ADDON_AUTO`); mục đã chọn từ trước vẫn hiện để bỏ được
  const oversizeChoices = others.filter((s) => s.applyMode !== 'auto' || s.code === item.oversizeItemCode);
  const addonChoices = others.filter((s) => s.applyMode !== 'auto' || item.requiredAddonCodes.includes(s.code));
  const autoAllowed = canAutoApply(item);
  const showGroup = canExclusiveGroup(item);
  const toggleAddon = (code: string) =>
    onChange({
      requiredAddonCodes: item.requiredAddonCodes.includes(code)
        ? item.requiredAddonCodes.filter((c) => c !== code)
        : [...item.requiredAddonCodes, code],
    });

  return (
    <DrawerSection title="4. Tự cộng hay tự chọn">
      <div className="flex flex-col gap-4">
        {!isBase && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-slate-700">Khoản này được tính khi nào</p>
            <div className="flex flex-wrap gap-1.5">
              {PRICE_APPLY_MODE_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={item.applyMode === o.value}
                  disabled={o.value === 'auto' && !autoAllowed && item.applyMode !== 'auto'}
                  onClick={() => onRuleChange({ applyMode: o.value })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              {item.applyMode === 'auto'
                ? 'Máy tự cộng khoản này cho mọi cửa nó áp dụng; người dùng không thấy để chọn.'
                : autoAllowed
                  ? 'Người dùng tick chọn khi thêm cửa.'
                  : 'Chỉ tự cộng được khi khoản không có biến thể, không tính theo mét và không tra theo chu vi.'}
            </p>
          </div>
        )}
        {showGroup && (
          <Input
            label="Nhóm loại trừ"
            value={item.exclusiveGroup ?? ''}
            maxLength={40}
            placeholder="VD: KHOA (chọn một mục trong nhóm thì bỏ mục khác cùng nhóm)"
            onChange={(e) => onChange({ exclusiveGroup: e.target.value || null })}
          />
        )}
        {isBase && (
          <Select
            side
            label="Phí khổ lớn tự cộng khi vượt giới hạn"
            value={item.oversizeItemCode ?? ''}
            options={oversizeChoices.map((s) => ({ value: s.code, label: `${s.code} · ${s.name}${s.applyMode === 'auto' ? ' (tự cộng, nên bỏ)' : ''}` }))}
            clearLabel="Không có"
            onChange={(v) => onChange({ oversizeItemCode: v || null })}
          />
        )}
        {isBase && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Mục bắt buộc đi kèm (tick sẵn khi chọn cửa)</p>
            {addonChoices.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có mục phát sinh nào để chọn.</p>
            ) : (
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {addonChoices.map((s) => (
                  <Chip key={s.code} selected={item.requiredAddonCodes.includes(s.code)} onClick={() => toggleAddon(s.code)} title={s.code}>
                    {s.name}
                    {s.applyMode === 'auto' && ' (tự cộng, nên bỏ)'}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DrawerSection>
  );
}
