'use client';

import { Input } from '@/components';
import { Chip, Select, Tag } from '@/components-remake';
import { getPriceUnitLabel, PRICE_ITEM_CATEGORY_MAP } from '@/config';
import type { PriceItemCategory, PriceSelection, SupplierPriceItemMeta } from '@/types';
import { PriceQuantityInput } from './price-quantity-input';

interface Props {
  /** Mục của bảng giá (catalog `/active`, `/{id}/catalog` hoặc nội dung bảng nháp) */
  items: SupplierPriceItemMeta[];
  /** Mã khoản phát sinh chọn được cho mẫu cửa (`getDoorSurchargeCodes`); null = không lọc, Backend kiểm lại */
  allowedCodes: string[] | null;
  /** Sản phẩm cơ bản đang chọn: các mục `requiredAddonCodes` của nó được gắn nhãn bắt buộc */
  baseItem?: SupplierPriceItemMeta | null;
  selections: PriceSelection[];
  onChange: (next: PriceSelection[]) => void;
}

/** Khoản phát sinh người dùng được chọn cho cửa này (khoản `auto` do BE tự cộng, không hiện để chọn) */
const isPickable = (item: SupplierPriceItemMeta, allowedCodes: string[] | null) =>
  item.kind === 'surcharge' && item.applyMode !== 'auto' && (allowedCodes === null || allowedCodes.includes(item.code));

/** Thêm các mục bắt buộc kèm theo của sản phẩm cơ bản vào lựa chọn (không trùng, giữ lựa chọn cũ; bỏ qua khoản tự cộng và mục không áp cho cửa) */
export function withRequiredAddons(
  base: SupplierPriceItemMeta | null | undefined,
  items: SupplierPriceItemMeta[],
  selections: PriceSelection[],
  allowedCodes: string[] | null,
): PriceSelection[] {
  if (!base) return selections;
  const missing = base.requiredAddonCodes.filter(
    (code) => items.some((i) => i.code === code && isPickable(i, allowedCodes)) && !selections.some((s) => s.itemCode === code),
  );
  if (missing.length === 0) return selections;
  return [
    ...selections,
    ...missing.map((code) => ({ itemCode: code, quantity: 1, variantKey: items.find((i) => i.code === code)?.variants[0]?.key ?? null })),
  ];
}

const usesLineSize = (item: SupplierPriceItemMeta) => item.xAxis === 'line_perimeter' || item.yAxis === 'line_perimeter';
const toInt = (v: string): number | null => (v ? Number(v.replace(/\D/g, '')) || null : null);

// Checklist hạng mục phát sinh (surcharge), nhóm theo category. Chỉ thu thập lựa chọn, giá do Backend tính
export function SupplierPriceChecklist({ items, allowedCodes, baseItem, selections, onChange }: Props) {
  const surcharges = items.filter((i) => isPickable(i, allowedCodes));
  const required = new Set(baseItem?.requiredAddonCodes ?? []);
  const groups = new Map<PriceItemCategory, SupplierPriceItemMeta[]>();
  surcharges.forEach((i) => {
    const key = i.category ?? 'other';
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  const picked = selections
    .map((sel) => ({ sel, item: surcharges.find((i) => i.code === sel.itemCode) }))
    .filter((p): p is { sel: PriceSelection; item: SupplierPriceItemMeta } => !!p.item);

  // Chọn một mục có nhóm loại trừ thì bỏ các mục khác cùng nhóm
  const sameGroup = (code: string, group: string) => items.some((i) => i.code === code && i.exclusiveGroup === group);
  const toggle = (item: SupplierPriceItemMeta) => {
    if (selections.some((s) => s.itemCode === item.code)) {
      onChange(selections.filter((s) => s.itemCode !== item.code));
      return;
    }
    const group = item.exclusiveGroup;
    const kept = group ? selections.filter((s) => !sameGroup(s.itemCode, group)) : selections;
    onChange([...kept, { itemCode: item.code, quantity: 1, variantKey: item.variants[0]?.key ?? null }]);
  };
  const patch = (code: string, next: Partial<PriceSelection>) =>
    onChange(selections.map((s) => (s.itemCode === code ? { ...s, ...next } : s)));

  if (surcharges.length === 0) {
    return <p className="text-sm text-slate-500">Bảng giá không có hạng mục phát sinh áp dụng cho mẫu cửa này.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {Array.from(groups, ([category, list]) => (
        <div key={category}>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">{PRICE_ITEM_CATEGORY_MAP[category]}</p>
          <div className="flex flex-wrap gap-1.5">
            {list.map((item) => (
              <Chip key={item.code} selected={selections.some((s) => s.itemCode === item.code)} onClick={() => toggle(item)} title={item.name}>
                {item.name}
                {required.has(item.code) && ' *'}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      {required.size > 0 && <p className="text-xs text-slate-500">* Mục bắt buộc kèm theo sản phẩm cơ bản đang chọn.</p>}

      {picked.length > 0 && (
        <ul className="flex flex-col gap-3 rounded-control border border-slate-200 p-2.5" aria-label="Hạng mục đã chọn">
          {picked.map(({ sel, item }) => (
            <li key={item.code} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,10rem)]">
              <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-slate-800 [overflow-wrap:anywhere]">
                <span>{item.name}</span>
                <span className="font-mono text-xs text-slate-500">{item.code}</span>
                <Tag tone="slate">{getPriceUnitLabel(item.unit)}</Tag>
                {required.has(item.code) && <Tag tone="teal">Bắt buộc kèm</Tag>}
              </p>
              <PriceQuantityInput unit={item.unit} value={sel.quantity} onChange={(quantity) => patch(item.code, { quantity })} />
              {item.variants.length > 0 ? (
                <Select
                  side
                  label={item.variantLabel || 'Lựa chọn'}
                  value={sel.variantKey ?? ''}
                  options={item.variants.map((v) => ({ value: v.key, label: v.label || v.key }))}
                  onChange={(v) => patch(item.code, { variantKey: v })}
                />
              ) : (
                <span />
              )}
              {usesLineSize(item) && (
                <div className="grid grid-cols-2 gap-2 sm:col-span-full">
                  <Input
                    label="Rộng (mm)"
                    inputMode="numeric"
                    className="tabular-nums text-right"
                    value={sel.lineWidthMm ?? ''}
                    onChange={(e) => patch(item.code, { lineWidthMm: toInt(e.target.value) })}
                  />
                  <Input
                    label="Cao (mm)"
                    inputMode="numeric"
                    className="tabular-nums text-right"
                    value={sel.lineHeightMm ?? ''}
                    onChange={(e) => patch(item.code, { lineHeightMm: toInt(e.target.value) })}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
