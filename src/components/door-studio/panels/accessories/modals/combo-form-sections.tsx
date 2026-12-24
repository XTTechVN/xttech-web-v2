import type { UseFormReturn } from 'react-hook-form';
import { CurrencyInput } from '@/components/input';
import { Chip, DrawerSection, Select } from '@/components-remake';
import { formatCurrency } from '@/utils';
import type { AccessoryComboCreate, Brand } from '@/types';
import { APPLY_FOR_OPTIONS, DOOR_TYPE_OPTIONS, OPENING_TYPE_OPTIONS } from './combo-modal.constants';
import { ComboSashesField } from './combo-sashes-field';

type ComboForm = UseFormReturn<AccessoryComboCreate>;

// Ô chọn cùng kiểu với `Input` để cả form đồng nhất
const FIELD = { labelClassName: 'font-semibold text-gray-700', triggerClassName: 'border-slate-200 bg-white' };

/** Hãng, phạm vi áp dụng, số cánh mỗi bộ và loại cửa */
export function ComboApplySection({ form, brandOptions }: { form: ComboForm; brandOptions: Brand[] }) {
  const { setValue, watch } = form;
  const formBrandId = watch('brandId');
  const applyFor = watch('applyFor');
  const openingType = watch('openingType');
  const sashesPerSet = watch('sashesPerSet');
  const doorTypes = watch('doorTypes') || [];
  const toggleDoorType = (value: string) =>
    setValue('doorTypes', doorTypes.includes(value) ? doorTypes.filter((t) => t !== value) : [...doorTypes, value], { shouldDirty: true });

  return (
    <DrawerSection title="Áp dụng cho">
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Select
          {...FIELD}
          label="Hãng phụ kiện"
          value={formBrandId ? String(formBrandId) : ''}
          onChange={(v) => setValue('brandId', v ? Number(v) : null, { shouldDirty: true })}
          options={brandOptions.map((b) => ({ value: String(b.id), label: b.name, hint: b.code }))}
          clearLabel="Tất cả / Chưa chọn hãng"
          placeholder="Tất cả / Chưa chọn hãng"
        />
        <Select
          {...FIELD}
          label="Dành cho"
          value={applyFor || 'khung'}
          onChange={(v) => setValue('applyFor', v as AccessoryComboCreate['applyFor'], { shouldDirty: true })}
          options={APPLY_FOR_OPTIONS}
        />
        {applyFor === 'huong_mo' && (
          <Select
            {...FIELD}
            label="Kiểu mở cánh"
            value={openingType || ''}
            onChange={(v) => setValue('openingType', v || null, { shouldDirty: true })}
            options={OPENING_TYPE_OPTIONS.filter((o) => o.value)}
            clearLabel="Chưa chọn"
            placeholder="Chọn kiểu mở"
          />
        )}
        <ComboSashesField
          applyFor={applyFor || 'khung'}
          value={sashesPerSet ?? null}
          onChange={(value) => setValue('sashesPerSet', value, { shouldDirty: true })}
        />
      </div>
      <div role="group" aria-label="Loại cửa áp dụng">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-gray-700">
            Loại cửa <span className="font-normal text-slate-500">(chọn được nhiều)</span>
          </span>
          {doorTypes.length > 0 && (
            <button type="button" onClick={() => setValue('doorTypes', [], { shouldDirty: true })} className="cursor-pointer font-medium text-primary hover:underline">
              Bỏ chọn ({doorTypes.length})
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {DOOR_TYPE_OPTIONS.map((opt) => (
            <Chip key={opt.value} selected={doorTypes.includes(opt.value)} onClick={() => toggleDoorType(opt.value)}>
              {opt.label}
            </Chip>
          ))}
        </div>
      </div>
    </DrawerSection>
  );
}

/** Giá gói nhập riêng, đối chiếu với tổng các món theo giá nhập hiện tại */
export function ComboPriceSection({ form, suggestedTotal }: { form: ComboForm; suggestedTotal: number }) {
  const { register, setValue, watch } = form;
  const totalPrice = Number(watch('totalComboPrice')) || 0;
  const diff = Math.round(totalPrice - suggestedTotal);

  return (
    <DrawerSection title="Giá gói">
      <div className="grid items-start gap-3 md:grid-cols-2">
        {/* Làm tròn khi hiển thị: ô tiền bỏ mọi ký tự không phải số nên phần lẻ sẽ bị đọc thành hàng chục */}
        <CurrencyInput
          label="Giá gói (VND)"
          inputMode="numeric"
          className="text-right font-medium tabular-nums"
          placeholder="Để trống: lấy tổng các món"
          value={totalPrice ? Math.round(totalPrice) : ''}
          onChange={(v) => setValue('totalComboPrice', v, { shouldDirty: true })}
        />
        <div className="rounded-control bg-slate-50 px-3 py-2.5 text-sm">
          <p className="flex items-baseline justify-between gap-3 text-slate-600">
            Tổng các món <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(Math.round(suggestedTotal))}</span>
          </p>
          {suggestedTotal > 0 && diff !== 0 && (
            <p className="mt-1 flex items-baseline justify-between gap-3 text-xs text-amber-700">
              {totalPrice > 0 ? `Giá gói ${diff > 0 ? 'cao' : 'thấp'} hơn ${formatCurrency(Math.abs(diff))}` : 'Chưa nhập giá gói'}
              <button
                type="button"
                onClick={() => setValue('totalComboPrice', suggestedTotal, { shouldDirty: true })}
                className="flex-none cursor-pointer font-semibold text-primary hover:underline"
              >
                Lấy giá này
              </button>
            </p>
          )}
        </div>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-700 md:min-h-0">
        <input type="checkbox" {...register('isDefault')} className="size-4 cursor-pointer accent-primary" />
        Đặt làm combo mặc định cho loại cửa
      </label>
    </DrawerSection>
  );
}
