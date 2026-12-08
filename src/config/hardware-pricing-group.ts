import type { PricingGroup } from '@/types';

export const PRICING_GROUP_MAP: Record<PricingGroup, string> = {
  door_material: 'Tính vào giá cửa',
  separate_accessory: 'Phụ kiện tính riêng',
};

/** Nhóm phụ kiện (hoặc kết quả áp dụng) chưa có khai báo */
export const PRICING_GROUP_UNDECLARED_LABEL = 'Chưa khai';

/** Phụ kiện không khai riêng */
export const PRICING_GROUP_INHERIT_LABEL = 'Theo nhóm';

export const PRICING_GROUP_OPTIONS: { value: PricingGroup; label: string }[] = [
  { value: 'door_material', label: PRICING_GROUP_MAP.door_material },
  { value: 'separate_accessory', label: PRICING_GROUP_MAP.separate_accessory },
];

export const formatPricingGroup = (group: PricingGroup | null | undefined): string =>
  group ? PRICING_GROUP_MAP[group] : PRICING_GROUP_UNDECLARED_LABEL;
