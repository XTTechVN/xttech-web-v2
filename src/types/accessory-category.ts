import type { SharedCatalogFields } from './catalog';

/** Cách tính tiền phụ kiện; nhãn ở `src/config/hardware-pricing-group.ts` */
export type PricingGroup = 'door_material' | 'separate_accessory';

export interface AccessoryCategory extends SharedCatalogFields {
  id: number;
  code: string;
  name: string;
  sortOrder?: number;
  description?: string | null;
  isActive?: boolean;
  /** null = chưa khai */
  pricingGroup: PricingGroup | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccessoryCategoryCreate {
  code: string;
  name: string;
  sortOrder?: number;
  description?: string;
  isActive?: boolean;
  pricingGroup?: PricingGroup | null;
}

export interface AccessoryCategoryUpdate {
  code?: string;
  name?: string;
  sortOrder?: number;
  description?: string | null;
  isActive?: boolean;
  /** Không gửi = giữ nguyên; null = bỏ khai báo */
  pricingGroup?: PricingGroup | null;
}

export interface AccessoryCategoryQueryParams {
  search?: string;
  code?: string;
  allowDeleted?: boolean;
  offset?: number;
  limit?: number;
}
