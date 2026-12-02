import type { SupplierPriceItem, SupplierPriceTier, SupplierPriceVariant } from '@/types';

// Hàm thuần xử lý ô giá khi đổi trục / biến thể. Không đụng React

const keyOf = (t: SupplierPriceTier) => `${t.variantKey ?? ''}|${t.xMax ?? ''}|${t.yMax ?? ''}`;

/** Bỏ ô trùng (cùng biến thể / X / Y), giữ ô đầu tiên */
export function dedupeTiers(tiers: SupplierPriceTier[]): SupplierPriceTier[] {
  const seen = new Set<string>();
  return tiers.filter((t) => {
    const k = keyOf(t);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Bỏ tọa độ của một trục (khi bỏ khai báo trục đó): ngưỡng về null rồi loại ô trùng */
export function clearAxisValues(tiers: SupplierPriceTier[], axis: 'x' | 'y'): SupplierPriceTier[] {
  return dedupeTiers(tiers.map((t) => (axis === 'x' ? { ...t, xMax: null } : { ...t, yMax: null })));
}

export const tiersOfVariant = (tiers: SupplierPriceTier[], variantKey: string | null) =>
  tiers.filter((t) => t.variantKey === variantKey);

export const replaceVariantTiers = (tiers: SupplierPriceTier[], variantKey: string | null, next: SupplierPriceTier[]) => [
  ...tiers.filter((t) => t.variantKey !== variantKey),
  ...next,
];

const nextVariantKey = (variants: SupplierPriceVariant[]): string => {
  let n = variants.length + 1;
  while (variants.some((v) => v.key === `v${n}`)) n += 1;
  return `v${n}`;
};

/** Thêm biến thể; lần đầu có biến thể thì ô giá chưa gắn biến thể chuyển sang biến thể đầu tiên */
export function addVariant(item: SupplierPriceItem): Pick<SupplierPriceItem, 'variants' | 'tiers'> {
  const key = nextVariantKey(item.variants);
  const variants = [...item.variants, { key, label: '' }];
  const tiers =
    item.variants.length === 0
      ? item.tiers.map((t) => ({ ...t, variantKey: key }))
      : [...item.tiers, { variantKey: key, xMax: null, yMax: null, price: null }];
  return { variants, tiers };
}

/** Đổi mã / nhãn một biến thể; đổi mã thì ô giá đi theo */
export function updateVariant(
  item: SupplierPriceItem,
  index: number,
  next: SupplierPriceVariant,
): Pick<SupplierPriceItem, 'variants' | 'tiers'> {
  const prev = item.variants[index];
  const variants = item.variants.map((v, i) => (i === index ? next : v));
  const tiers = prev.key === next.key ? item.tiers : item.tiers.map((t) => (t.variantKey === prev.key ? { ...t, variantKey: next.key } : t));
  return { variants, tiers };
}

/** Xóa biến thể cùng ô giá của nó; xóa biến thể cuối cùng thì ô giá của nó thành ô không biến thể */
export function removeVariant(item: SupplierPriceItem, index: number): Pick<SupplierPriceItem, 'variants' | 'tiers'> {
  const removed = item.variants[index];
  const variants = item.variants.filter((_, i) => i !== index);
  if (variants.length === 0) {
    return { variants, tiers: item.tiers.filter((t) => t.variantKey === removed.key).map((t) => ({ ...t, variantKey: null })) };
  }
  return { variants, tiers: item.tiers.filter((t) => t.variantKey !== removed.key) };
}
