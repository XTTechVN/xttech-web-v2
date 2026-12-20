import { Tag } from '@/components-remake';
import { PROFILE_PRICING_UNIT_SUFFIX_MAP } from '@/config';
import type { ProfileBar } from '@/types';
import { formatCurrency } from '@/utils';

/** Đơn giá gốc theo đơn vị của cách tính (đ/kg của màu, hoặc giá riêng đ/cây, đ/m) */
export function profileUnitPriceLabel(b: ProfileBar): string | null {
  const mode = b.pricingMode ?? 'by_weight';
  const price = mode === 'by_weight' ? b.effectivePricePerKg : b.overrideUnitPrice;
  if (!price || price <= 0) return null;
  const color = mode === 'by_weight' && b.effectiveColorName ? ` · ${b.effectiveColorName}` : '';
  return `${price.toLocaleString('vi-VN')} ${PROFILE_PRICING_UNIT_SUFFIX_MAP[mode]}${color}`;
}

export function ProfileBarPrice({ bar }: { bar: ProfileBar }) {
  if (!bar.effectiveBarPrice || bar.resolvedPriceSource === 'unpriced') return <Tag tone="amber">Chưa có giá</Tag>;
  return <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(bar.effectiveBarPrice)}</span>;
}
