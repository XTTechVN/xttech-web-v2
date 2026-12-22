import type { AccessoryPriceSource } from '@/types';

export const ACCESSORY_PRICE_SOURCE_MAP: Record<AccessoryPriceSource, string> = {
  receipt: 'Phiếu nhập',
  manual: 'Sửa tay',
  excel_import: 'Nhập Excel',
};
