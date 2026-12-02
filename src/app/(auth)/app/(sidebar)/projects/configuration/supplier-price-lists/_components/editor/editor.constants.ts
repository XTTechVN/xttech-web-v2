import type { PriceItemKind, SupplierPriceItem } from '@/types';

export type EditorTab = 'base' | 'surcharge' | 'calc';

export const EDITOR_TABS: { value: EditorTab; label: string }[] = [
  { value: 'base', label: 'Sản phẩm' },
  { value: 'surcharge', label: 'Phát sinh' },
  { value: 'calc', label: 'Thử tính' },
];

export const MAX_ITEMS = 500;

/** Mục mới: một ô giá trống ("báo giá riêng") để người dùng điền tiếp */
export function createEmptyItem(kind: PriceItemKind, sortOrder: number): SupplierPriceItem {
  return {
    code: '',
    kind,
    name: '',
    category: kind === 'surcharge' ? 'other' : null,
    productType: kind === 'base' ? 'single' : null,
    unit: 'set',
    xAxis: null,
    yAxis: null,
    variantLabel: null,
    variants: [],
    limitMinWidthMm: null,
    limitMaxWidthMm: null,
    limitMaxHeightMm: null,
    oversizeItemCode: null,
    requiredAddonCodes: [],
    appliesTo: { codePrefixes: [] },
    note: null,
    sortOrder,
    tiers: [{ variantKey: null, xMax: null, yMax: null, price: null }],
  };
}

/** Chuỗi gõ → số nguyên dương hoặc null (rỗng) */
export const toPositiveInt = (raw: string): number | null => {
  const digits = raw.replace(/\D/g, '');
  const n = digits ? Number(digits) : 0;
  return n > 0 ? n : null;
};
