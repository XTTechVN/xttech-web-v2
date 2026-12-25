import type { AccessoryCategory, PricingGroup } from './accessory-category';
import type { Brand } from './brand';
import type { SharedCatalogFields } from './catalog';

export type AccessoryUnit = 'set' | 'pcs' | 'pair' | 'unit' | 'roll' | 'box' | 'bag' | 'meter' | 'bottle' | 'sheet' | 'bar' | 'sqm' | 'kg' | 'tube';

export interface AccessoryUnitConfig {
  label: string;
  className: string;
}

export const ACCESSORY_UNIT_CONFIG: Record<string, AccessoryUnitConfig> = {
  set: {
    label: 'Bộ',
    className: 'bg-teal-50 text-teal-700 border-teal-200/70',
  },
  pcs: {
    label: 'Cái',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  unit: {
    label: 'Chiếc',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  },
  pair: {
    label: 'Đôi / Cặp',
    className: 'bg-purple-50 text-purple-700 border-purple-200/70',
  },
  roll: {
    label: 'Cuộn',
    className: 'bg-amber-50 text-amber-700 border-amber-200/70',
  },
  box: {
    label: 'Hộp',
    className: 'bg-sky-50 text-sky-700 border-sky-200/70',
  },
  bag: {
    label: 'Túi',
    className: 'bg-cyan-50 text-cyan-700 border-cyan-200/70',
  },
  meter: {
    label: 'Mét',
    className: 'bg-rose-50 text-rose-700 border-rose-200/70',
  },
  bottle: {
    label: 'Chai / Tuýp',
    className: 'bg-pink-50 text-pink-700 border-pink-200/70',
  },
  sheet: {
    label: 'Tấm',
    className: 'bg-orange-50 text-orange-700 border-orange-200/70',
  },
  bar: {
    label: 'Cây',
    className: 'bg-slate-50 text-slate-700 border-slate-200/70',
  },
  sqm: {
    label: 'm²',
    className: 'bg-blue-50 text-blue-700 border-blue-200/70',
  },
  kg: {
    label: 'kg',
    className: 'bg-lime-50 text-lime-700 border-lime-200/70',
  },
  tube: {
    label: 'Tuýp',
    className: 'bg-pink-50 text-pink-700 border-pink-200/70',
  },
};

export const ACCESSORY_UNIT_MAP: Record<string, string> = {
  set: 'Bộ',
  pcs: 'Cái',
  unit: 'Chiếc',
  pair: 'Đôi / Cặp',
  roll: 'Cuộn',
  box: 'Hộp',
  bag: 'Túi',
  meter: 'Mét',
  bottle: 'Chai / Tuýp',
  sheet: 'Tấm',
  bar: 'Cây',
  sqm: 'm²',
  kg: 'kg',
  tube: 'Tuýp',
};

export const getAccessoryUnitConfig = (unit: string | null | undefined): AccessoryUnitConfig => {
  if (!unit) {
    return {
      label: '—',
      className: 'bg-gray-100 text-gray-500 border-gray-200',
    };
  }
  const key = unit.toLowerCase();
  return (
    ACCESSORY_UNIT_CONFIG[key] || {
      label: unit,
      className: 'bg-gray-100 text-gray-700 border-gray-200',
    }
  );
};

export const formatAccessoryUnit = (unit: string | null | undefined): string => {
  if (!unit) return '';
  return ACCESSORY_UNIT_MAP[unit.toLowerCase()] || unit;
};

export const ACCESSORY_COLOR_MAP: Record<string, string> = {
  black: 'Đen tuyền',
  white: 'Trắng sứ',
  silver: 'Bạc ánh kim',
  gold: 'Vàng champagne',
  grey: 'Xám ghi',
  gray: 'Xám ghi',
  brown: 'Nâu cafe',
};

export type AccessoryPriceSource = 'receipt' | 'manual' | 'excel_import';

export interface AccessoryPriceHistoryItem {
  id: number;
  accessoryId: number;
  oldPrice: number;
  newPrice: number;
  source: AccessoryPriceSource;
  receiptId: number | null;
  receiptCode: string | null;
  warehouseItemId: number | null;
  changedById: string | null;
  changedByName: string | null;
  changedAt: string;
  note: string | null;
}

export interface Accessory extends SharedCatalogFields {
  id: number;
  code: string | null;
  categoryId?: number | null;
  category?: AccessoryCategory | null;
  brandId?: number | null;
  brand?: Brand | null;
  name: string;
  specification: string | null;
  unit: string | null;
  unitLabel?: string | null;
  color?: string | null;
  costPrice: number;
  /** Nguồn của lần đổi giá nhập gần nhất; null = chưa có lịch sử */
  costPriceSource: AccessoryPriceSource | null;
  costPriceReceiptId: number | null;
  costPriceReceiptCode: string | null;
  costPriceUpdatedAt: string | null;
  imagePath: string | null;
  isActive?: boolean;
  /** Khai riêng trên phụ kiện; null = theo nhóm */
  pricingGroup: PricingGroup | null;
  /** Chỉ đọc: cách tính đang áp dụng (món, rồi nhóm); null = chưa khai */
  resolvedPricingGroup: PricingGroup | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccessoryDropdownItem {
  id: number;
  name: string;
  code?: string | null;
  unit?: string | null;
  unitLabel?: string | null;
}

export interface AccessoryCreate {
  name: string;
  code?: string;
  categoryId?: number | null;
  brandId?: number | null;
  specification?: string;
  unit?: string;
  color?: string;
  costPrice?: number;
  imagePath?: string;
  isActive?: boolean;
  pricingGroup?: PricingGroup | null;
}

export interface AccessoryUpdate {
  name?: string;
  code?: string;
  categoryId?: number | null;
  brandId?: number | null;
  specification?: string;
  unit?: string;
  color?: string;
  costPrice?: number;
  imagePath?: string;
  isActive?: boolean;
  /** Không gửi = giữ nguyên; null = theo nhóm */
  pricingGroup?: PricingGroup | null;
}

export interface AccessoryQueryParams {
  search?: string;
  code?: string;
  unit?: AccessoryUnit | string;
  categoryId?: number;
  brandId?: number;
  isActive?: boolean;
  offset?: number;
  limit?: number;
  orderBy?: string;
  sortBy?: 'asc' | 'desc';
  allowDeleted?: boolean;
  materialId?: number;
  doorId?: number;
}

export interface AccessoryAssignDoors {
  doorIds: number[];
}

export interface AccessoryUnassignDoors {
  doorIds: number[];
}

export interface AccessoryAssignMaterials {
  materialIds: number[];
}

export interface AccessoryUnassignMaterials {
  materialIds: number[];
}

/** Combo đang chứa phụ kiện, chặn việc xóa phụ kiện đó */
export interface AccessoryDeleteImpactCombo {
  id: number;
  code: string;
  name: string;
  brandName: string | null;
  isActive: boolean;
}

export interface AccessoryDeleteImpactItem {
  accessoryId: number;
  accessoryCode: string | null;
  accessoryName: string;
  combos: AccessoryDeleteImpactCombo[];
}

/** Chỉ gồm phụ kiện bị vướng; `items` rỗng = xóa được */
export interface AccessoryDeleteImpact {
  items: AccessoryDeleteImpactItem[];
}
