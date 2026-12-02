'use client';

import { Input } from '@/components';
import { Chip, DrawerSection, Select } from '@/components-remake';
import type { SupplierPriceItem } from '@/types';
import { toPositiveInt } from './editor.constants';
import type { ItemSectionProps } from './item-form-basic';

interface Props extends ItemSectionProps {
  /** Các mục phát sinh khác trong bảng giá, làm lựa chọn cho phí khổ lớn / phụ kiện bắt buộc */
  surcharges: SupplierPriceItem[];
}

// Mục 3: giới hạn kích thước, phí khổ lớn tự cộng, mục bắt buộc đi kèm
export function ItemFormLimits({ item, onChange, surcharges }: Props) {
  const isBase = item.kind === 'base';
  const others = surcharges.filter((s) => s.code && s.code !== item.code);
  const toggleAddon = (code: string) =>
    onChange({
      requiredAddonCodes: item.requiredAddonCodes.includes(code)
        ? item.requiredAddonCodes.filter((c) => c !== code)
        : [...item.requiredAddonCodes, code],
    });

  return (
    <DrawerSection title="Giới hạn kích thước" hint="Để trống = không giới hạn. Vượt giới hạn sẽ cảnh báo hoặc tự cộng phí khổ lớn.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Input label="Rộng tối thiểu (mm)" inputMode="numeric" className="tabular-nums" value={item.limitMinWidthMm ?? ''} onChange={(e) => onChange({ limitMinWidthMm: toPositiveInt(e.target.value) })} />
        <Input label="Rộng tối đa (mm)" inputMode="numeric" className="tabular-nums" value={item.limitMaxWidthMm ?? ''} onChange={(e) => onChange({ limitMaxWidthMm: toPositiveInt(e.target.value) })} />
        <Input label="Cao tối đa (mm)" inputMode="numeric" className="tabular-nums" value={item.limitMaxHeightMm ?? ''} onChange={(e) => onChange({ limitMaxHeightMm: toPositiveInt(e.target.value) })} />
      </div>
      {isBase && (
        <div className="mt-4">
          <Select
            side
            label="Phí khổ lớn tự cộng khi vượt giới hạn"
            value={item.oversizeItemCode ?? ''}
            options={others.map((s) => ({ value: s.code, label: `${s.code} · ${s.name}` }))}
            clearLabel="Không có"
            onChange={(v) => onChange({ oversizeItemCode: v || null })}
          />
        </div>
      )}
      {isBase && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Mục bắt buộc đi kèm (tick sẵn khi chọn cửa)</p>
          {others.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có mục phát sinh nào để chọn.</p>
          ) : (
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {others.map((s) => (
                <Chip key={s.code} selected={item.requiredAddonCodes.includes(s.code)} onClick={() => toggleAddon(s.code)} title={s.code}>
                  {s.name}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
    </DrawerSection>
  );
}
