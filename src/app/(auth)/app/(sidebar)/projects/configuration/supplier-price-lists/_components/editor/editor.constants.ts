import type { PriceItemKind, SupplierPriceItem } from '@/types';

export type EditorTab = 'base' | 'surcharge' | 'calc';

export const EDITOR_TABS: { value: EditorTab; label: string }[] = [
  { value: 'base', label: 'Sản phẩm' },
  { value: 'surcharge', label: 'Phát sinh' },
  { value: 'calc', label: 'Thử tính' },
];

export const MAX_ITEMS = 500;

/** Các ô giới hạn khổ cửa của một mục giá (mm; trống = không giới hạn) */
export const ITEM_LIMIT_FIELDS = [
  { key: 'limitMinWidthMm', label: 'Rộng tối thiểu (mm)' },
  { key: 'limitMaxWidthMm', label: 'Rộng tối đa (mm)' },
  { key: 'limitMinHeightMm', label: 'Cao tối thiểu (mm)' },
  { key: 'limitMaxHeightMm', label: 'Cao tối đa (mm)' },
] as const;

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
    limitMinHeightMm: null,
    oversizeItemCode: null,
    requiredAddonCodes: [],
    // Theo luật suy phạm vi của BE: chưa liên kết mẫu cửa, chưa có tiền tố → áp cho mọi cửa
    appliesScope: 'all',
    appliesTo: { codePrefixes: [], supplierDoorIds: [] },
    applyMode: 'manual',
    exclusiveGroup: null,
    minBillableQty: null,
    minAmount: null,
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
