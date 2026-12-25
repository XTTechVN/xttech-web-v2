'use client';

import { useMemo } from 'react';
import type { FieldArrayWithId, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/input';
import { Button, IconAction, Select } from '@/components-remake';
import { formatCurrency } from '@/utils';
import type { AccessoryComboCreate, AccessoryComboItem } from '@/types';

export interface ComboAccessoryOption {
  value: number;
  label: string;
  name: string;
  code?: string;
  /** Giá nhập kèm đơn vị tính, ví dụ "185.000 VND/Bộ" */
  subLabel?: string;
}

interface ComboItemsEditorProps {
  fields: FieldArrayWithId<AccessoryComboCreate, 'comboItems', 'id'>[];
  comboItems: AccessoryComboItem[] | undefined;
  accessoryOptions: ComboAccessoryOption[];
  priceMap: Map<number, number>;
  register: UseFormRegister<AccessoryComboCreate>;
  setValue: UseFormSetValue<AccessoryComboCreate>;
  onAppend: () => void;
  onRemove: (idx: number) => void;
}

// Từ 768px: một hàng 5 cột; điện thoại: phụ kiện + xóa, số lượng + vị trí lắp, thành tiền
const COLS = 'md:grid-cols-[minmax(0,1fr)_9rem_4.5rem_7rem_2.25rem]';

export function ComboItemsEditor({ fields, comboItems, accessoryOptions, priceMap, register, setValue, onAppend, onRemove }: ComboItemsEditorProps) {
  const byId = useMemo(() => new Map(accessoryOptions.map((o) => [o.value, o])), [accessoryOptions]);
  const selectOptions = useMemo(
    () => accessoryOptions.map((o) => ({ value: String(o.value), label: o.name, hint: [o.code, o.subLabel].filter(Boolean).join(' · ') })),
    [accessoryOptions],
  );

  return (
    <div>
      {fields.length > 0 && (
        <div aria-hidden className={`hidden gap-2 border-b border-slate-200 pb-2 text-xs font-medium text-slate-500 md:grid ${COLS}`}>
          <span>Phụ kiện</span>
          <span>Vị trí lắp</span>
          <span>Số lượng</span>
          <span className="text-right">Thành tiền</span>
        </div>
      )}
      <ul className="divide-y divide-slate-100">
        {fields.map((field, idx) => {
          const item = comboItems?.[idx];
          const accessoryId = Number(item?.accessoryId) || 0;
          const option = byId.get(accessoryId);
          const price = priceMap.get(accessoryId) ?? 0;
          return (
            <li key={field.id} className={`grid grid-cols-[5rem_minmax(0,1fr)_2.75rem] items-start gap-2 py-3 ${COLS}`}>
              <div className="col-span-2 min-w-0 md:col-span-1">
                <Select
                  label={`Phụ kiện món ${idx + 1}`}
                  labelClassName="sr-only"
                  triggerClassName="border-slate-200 bg-white"
                  value={accessoryId ? String(accessoryId) : ''}
                  options={selectOptions}
                  onChange={(v) => setValue(`comboItems.${idx}.accessoryId`, Number(v), { shouldDirty: true })}
                  placeholder="Chọn phụ kiện..."
                  searchable
                  menuMinWidth={420}
                  menuMaxHeight={360}
                />
                {option && (
                  <p className="mt-1 text-xs text-slate-500 [overflow-wrap:anywhere]">
                    {option.code && `${option.code} · `}
                    {price > 0 ? option.subLabel : <span className="text-amber-700">Chưa có giá nhập</span>}
                  </p>
                )}
                {!accessoryId && <p className="mt-1 text-xs text-amber-700">Chưa chọn phụ kiện, dòng này sẽ không được lưu</p>}
              </div>
              <div className="order-3 md:order-none">
                <Input aria-label={`Vị trí lắp món ${idx + 1}`} placeholder="Vị trí lắp" className="h-11 md:h-10" {...register(`comboItems.${idx}.note`)} />
              </div>
              <div className="order-2 md:order-none">
                <Input
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  aria-label={`Số lượng món ${idx + 1}`}
                  className="h-11 text-right tabular-nums md:h-10"
                  {...register(`comboItems.${idx}.quantity`, { required: true })}
                />
              </div>
              <p className="order-4 col-span-3 flex items-center justify-between text-sm font-medium tabular-nums text-slate-900 md:order-none md:col-span-1 md:h-10 md:justify-end">
                <span className="text-xs font-normal text-slate-500 md:hidden">Thành tiền</span>
                {price > 0 ? formatCurrency(price * (Number(item?.quantity) || 1)) : '–'}
              </p>
              <div className="order-1 md:order-none">
                <IconAction label={`Xóa món ${idx + 1}`} danger onClick={() => onRemove(idx)}>
                  <Trash2 size={16} />
                </IconAction>
              </div>
            </li>
          );
        })}
      </ul>
      {fields.length === 0 && <p className="pb-3 text-sm text-slate-500">Chưa có món nào.</p>}
      <Button variant="outline" icon={<Plus size={16} />} onClick={onAppend}>
        Thêm món
      </Button>
    </div>
  );
}
