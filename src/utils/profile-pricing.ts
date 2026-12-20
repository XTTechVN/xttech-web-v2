// Định giá thanh profile, đối xứng với `profile_bar_pricing.py` ở backend. Màu chưa có giá/kg = 0đ, không tự đặt giá thay
import type { ProfilePricingMode, ResolvedProfilePriceSource } from '@/types';

export const DEFAULT_ALUMINUM_PRICE_PER_KG = 0;
export const DEFAULT_BAR_LENGTH_MM = 6000;

export interface ProfileBarPricingInput {
  pricingMode?: ProfilePricingMode | null;
  overrideUnitPrice?: number | null;
  weightPerM?: number | null;
  barLengthMm?: number | null;
}

export interface ProfileBarEffectivePrice {
  /** Đơn giá một cây (VND, nguyên đồng) */
  barPrice: number;
  source: ResolvedProfilePriceSource;
}

export const resolveBarLengthMm = (barLengthMm?: number | null): number =>
  barLengthMm && barLengthMm > 0 ? barLengthMm : DEFAULT_BAR_LENGTH_MM;

export function resolveProfileBarEffectivePrice(
  bar: ProfileBarPricingInput,
  pricePerKg?: number | null,
): ProfileBarEffectivePrice {
  const lengthM = resolveBarLengthMm(bar.barLengthMm) / 1000;
  const mode = bar.pricingMode ?? 'by_weight';

  if (mode !== 'by_weight') {
    const override = bar.overrideUnitPrice ?? 0;
    if (override <= 0) return { barPrice: 0, source: 'unpriced' };
    return mode === 'fixed_per_bar'
      ? { barPrice: Math.round(override), source: 'override_bar' }
      : { barPrice: Math.round(override * lengthM), source: 'override_meter' };
  }

  const perKg = pricePerKg && pricePerKg > 0 ? pricePerKg : DEFAULT_ALUMINUM_PRICE_PER_KG;
  const barPrice = Math.round((bar.weightPerM ?? 0) * lengthM * perKg);
  return { barPrice, source: barPrice > 0 ? 'brand_color' : 'unpriced' };
}

/** Đơn giá một cây khi nhập kho theo đ/kg; chỉ để xem trước, máy chủ tính lại */
export const calcBarPriceFromKg = (pricePerKg: number, weightPerM: number, barLengthMm: number): number =>
  Math.round((pricePerKg * weightPerM * barLengthMm) / 1000);
