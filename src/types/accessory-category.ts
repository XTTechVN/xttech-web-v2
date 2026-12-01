import type { SharedCatalogFields } from './catalog';

export interface AccessoryCategory extends SharedCatalogFields {
  id: number;
  code: string;
  name: string;
  sortOrder?: number;
  description?: string | null;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AccessoryCategoryCreate {
  code: string;
  name: string;
  sortOrder?: number;
  description?: string;
  isActive?: boolean;
}

export interface AccessoryCategoryUpdate {
  code?: string;
  name?: string;
  sortOrder?: number;
  description?: string | null;
  isActive?: boolean;
}

export interface AccessoryCategoryQueryParams {
  search?: string;
  code?: string;
  allowDeleted?: boolean;
  offset?: number;
  limit?: number;
}
