'use client';

import { Input } from '@/components';
import { Chip, Select, Tag } from '@/components-remake';
import { getPriceUnitLabel, PRICE_ITEM_CATEGORY_MAP } from '@/config';
import type { PriceItemCategory, PriceSelection, SupplierPriceItemMeta, SupplierProductType } from '@/types';

interface Props {
  /** Mục của bảng giá (catalog `/active` hoặc nội dung bảng nháp) */
  items: SupplierPriceItemMeta[];
  /** Mã mẫu cửa NCC để lọc theo `appliesTo.codePrefixes`; null = hiện tất cả, Backend kiểm lại */
  doorCode?: string | null;
  /** Sản phẩm cơ bản đang chọn: các mục `requiredAddonCodes` của nó được gắn nhãn bắt buộc */
  baseItem?: SupplierPriceItemMeta | null;
  selections: PriceSelection[];
  onChange: (next: PriceSelection[]) => void;
}

/** Mục có áp cho mẫu cửa này không (rỗng = áp cho mọi cửa; không biết mã cửa = không lọc) */
export function isItemApplicable(item: SupplierPriceItemMeta, doorCode?: string | null): boolean {
  const prefixes = item.appliesTo.codePrefixes;
  if (prefixes.length === 0 || !doorCode) return true;
  const code = doorCode.toLowerCase();
  return prefixes.some((p) => code.startsWith(p.toLowerCase()));
}

/** Sản phẩm cơ bản của bảng giá áp được cho mẫu cửa (đúng loại sản phẩm và đúng tiền tố mã); một nguồn cho danh sách, drawer và popup chọn cửa */
export function getApplicableBases(
  items: SupplierPriceItemMeta[],
  door: { code: string; productType: SupplierProductType | null } | null | undefined,
): SupplierPriceItemMeta[] {
  const productType = door?.productType ?? null;
  return items.filter(
    (i) => i.kind === 'base' && (!productType || !i.productType || i.productType === productType) && isItemApplicable(i, door?.code),
  );
}

/** Thêm các mục bắt buộc kèm theo của sản phẩm cơ bản vào lựa chọn (không trùng, giữ lựa chọn cũ) */
export function withRequiredAddons(
  base: SupplierPriceItemMeta | null | undefined,
  items: SupplierPriceItemMeta[],
  selections: PriceSelection[],
): PriceSelection[] {
  if (!base) return selections;
  const missing = base.requiredAddonCodes.filter(
    (code) => items.some((i) => i.code === code) && !selections.some((s) => s.itemCode === code),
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
export function SupplierPriceChecklist({ items, doorCode, baseItem, selections, onChange }: Props) {
  const surcharges = items.filter((i) => i.kind === 'surcharge' && isItemApplicable(i, doorCode));
  const required = new Set(baseItem?.requiredAddonCodes ?? []);
  const groups = new Map<PriceItemCategory, SupplierPriceItemMeta[]>();
  surcharges.forEach((i) => {
    const key = i.category ?? 'other';
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  const picked = selections
    .map((sel) => ({ sel, item: surcharges.find((i) => i.code === sel.itemCode) }))
    .filter((p): p is { sel: PriceSelection; item: SupplierPriceItemMeta } => !!p.item);

  const toggle = (item: SupplierPriceItemMeta) =>
    onChange(
      selections.some((s) => s.itemCode === item.code)
        ? selections.filter((s) => s.itemCode !== item.code)
        : [...selections, { itemCode: item.code, quantity: 1, variantKey: item.variants[0]?.key ?? null }],
    );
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
            <li key={item.code} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_minmax(0,10rem)]">
              <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-slate-800 [overflow-wrap:anywhere]">
                <span>{item.name}</span>
                <span className="font-mono text-xs text-slate-500">{item.code}</span>
                <Tag tone="slate">{getPriceUnitLabel(item.unit)}</Tag>
                {required.has(item.code) && <Tag tone="teal">Bắt buộc kèm</Tag>}
              </p>
              <Input
                label="SL"
                type="number"
                min={1}
                max={99}
                className="tabular-nums text-right"
                value={sel.quantity}
                onChange={(e) => patch(item.code, { quantity: Math.min(99, Math.max(1, Number(e.target.value) || 1)) })}
              />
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
