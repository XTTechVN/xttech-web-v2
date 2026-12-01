import type { SharedCatalogFields } from './catalog';

export interface Brand extends SharedCatalogFields {
  id: number;
  code: string;
  name: string;
  brandType: 'aluminum' | 'accessory' | 'both' | string;
  originCountry?: string | null;
  website?: string | null;
  logoPath?: string | null;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  barLengthMm?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandCreate {
  code: string;
  name: string;
  brandType?: string;
  originCountry?: string | null;
  website?: string | null;
  logoPath?: string | null;
  description?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  barLengthMm?: number | null;
  /** Hệ màu tạo cùng lúc với hãng */
  colors?: BrandCreateColor[];
}

/** Một màu gửi kèm khi tạo hãng (backend tự gán `brandId`) */
export type BrandCreateColor = Required<Omit<BrandColorCreate, 'brandId'>>;

export interface BrandUpdate {
  code?: string;
  name?: string;
  brandType?: string;
  originCountry?: string | null;
  website?: string | null;
  logoPath?: string | null;
  description?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  barLengthMm?: number | null;
}

export interface BrandQueryParams {
  search?: string;
  brandType?: string;
  isActive?: boolean;
  allowDeleted?: boolean;
  offset?: number;
  limit?: number;
}

export interface BrandColor extends SharedCatalogFields {
  id: number;
  brandId: number;
  code: string;
  name: string;
  colorHex: string;
  surfaceType: 'anodize' | 'powder_coat' | 'wood_grain' | string;
  pricePerKg: number;
  priceMultiplier: number;
  isDefault: boolean;
  isActive: boolean;
  brand?: Brand | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandColorCreate {
  brandId: number;
  code: string;
  name: string;
  colorHex: string;
  surfaceType?: string;
  pricePerKg: number;
  priceMultiplier?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface BrandColorUpdate {
  brandId?: number;
  code?: string;
  name?: string;
  colorHex?: string;
  surfaceType?: string;
  pricePerKg?: number;
  priceMultiplier?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface BrandColorQueryParams {
  search?: string;
  brandId?: number;
  isActive?: boolean;
  offset?: number;
  limit?: number;
}

/** Lấy `isPlatformAdmin` từ `useCatalogReadOnly()` (hoặc truyền hàm kiểm tra tương thích) */
type BrandFavoriteGuard = boolean | ((brand: Pick<Brand, 'isSystem'>) => boolean);

// Bản hệ thống chưa CoW (ở org thường) không tính là hãng mặc định của org
export function isBrandFavorite(brand: Pick<Brand, 'sortOrder' | 'isSystem'>, guard: BrandFavoriteGuard): boolean {
  const isBlocked = typeof guard === 'function' ? guard(brand) : !guard && !!brand.isSystem;
  return !isBlocked && (brand.sortOrder ?? 0) > 0;
}

// Mỗi nhóm (nhôm, phụ kiện) chỉ có một hãng mặc định; hãng `both` thuộc cả hai nhóm, hãng chưa có loại tính là nhóm nhôm
export const brandGroupsOf = (b: Pick<Brand, 'brandType'>): string[] =>
  b.brandType === 'both' ? ['aluminum', 'accessory'] : b.brandType === 'accessory' ? ['accessory'] : ['aluminum'];

// Các hãng mặc định khác cùng nhóm với `b` (cần bỏ cờ khi đặt `b` làm mặc định)
export function otherFavoritesOf<T extends Pick<Brand, 'id' | 'brandType' | 'sortOrder' | 'isSystem'>>(
  brands: T[],
  b: Pick<Brand, 'id' | 'brandType'>,
  guard: BrandFavoriteGuard,
): T[] {
  const groups = brandGroupsOf(b);
  return brands.filter((x) => x.id !== b.id && isBrandFavorite(x, guard) && brandGroupsOf(x).some((g) => groups.includes(g)));
}

export function getDefaultBrandId<T extends Pick<Brand, 'id' | 'sortOrder' | 'isSystem'>>(brands: T[], guard: BrandFavoriteGuard): number | null {
  const favoriteBrand = brands.find((x) => isBrandFavorite(x, guard));
  return favoriteBrand?.id ?? brands[0]?.id ?? null;
}
