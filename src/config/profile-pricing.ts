import type { ProfilePricingMode } from '@/types';

export const PROFILE_PRICING_MODE_MAP: Record<ProfilePricingMode, string> = {
  by_weight: 'Theo trọng lượng (giá/kg của màu)',
  fixed_per_bar: 'Giá cố định theo cây',
  fixed_per_m: 'Giá cố định theo mét',
};

export const PROFILE_PRICING_MODE_OPTIONS: { value: ProfilePricingMode; label: string }[] = (
  Object.keys(PROFILE_PRICING_MODE_MAP) as ProfilePricingMode[]
).map((value) => ({ value, label: PROFILE_PRICING_MODE_MAP[value] }));

export const PROFILE_PRICING_UNIT_SUFFIX_MAP: Record<ProfilePricingMode, string> = {
  by_weight: 'đ/kg',
  fixed_per_bar: 'đ/cây',
  fixed_per_m: 'đ/m',
};

export const missingColorPriceMessage = (count: number) => `Có ${count} bộ cửa dùng màu chưa cấu hình giá/kg`;
