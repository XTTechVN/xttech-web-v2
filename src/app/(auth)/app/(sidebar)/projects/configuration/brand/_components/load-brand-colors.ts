import { getBrandColors } from '@/actions';
import type { BrandColor, BrandCreateColor } from '@/types';

// Tải đủ mọi màu của hãng gốc (kể cả màu tạm ngưng) để gửi kèm khi tạo bản sao
export async function loadBrandColors(brandId: number): Promise<BrandCreateColor[]> {
  const all: BrandColor[] = [];
  let hasNext = true;
  while (hasNext) {
    const page = await getBrandColors({ brandId, limit: 1000, offset: all.length });
    all.push(...page.items);
    hasNext = page.meta.next && page.items.length > 0;
  }
  return all.map((c) => ({
    code: c.code,
    name: c.name,
    colorHex: c.colorHex,
    surfaceType: c.surfaceType,
    pricePerKg: c.pricePerKg,
    priceMultiplier: c.priceMultiplier,
    isDefault: c.isDefault,
    isActive: c.isActive,
  }));
}
