import type { WarehouseItem, WarehouseItemType } from '@/types';
import { toDisplayUnit } from '../utils/unit-mapping';

export interface FormRow {
  id: string;
  itemId?: number;
  itemCode: string;
  itemName: string;
  unit: string;
  itemType?: WarehouseItemType;
  profileBarId?: number;
  colorId?: number | null;
  colorName?: string | null;
  quantity: number | string;
  unitPrice: number | string;
  note?: string;
  /** Vật tư chưa có trong kho: nhập mã, tên bằng tay */
  manual?: boolean;
}

let seq = 0;
export const newRow = (patch?: Partial<FormRow>): FormRow => ({
  id: `row-${Date.now()}-${seq++}`,
  itemCode: '',
  itemName: '',
  unit: 'Cây',
  colorName: '',
  quantity: 1,
  unitPrice: 0,
  ...patch,
});

export const rowTotal = (r: FormRow) => (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0);

/** Phần của một dòng lấy theo vật tư trong kho */
export const itemPatch = (i: WarehouseItem) => ({
  itemId: i.id,
  itemCode: i.itemCode,
  itemName: i.itemName,
  itemType: i.itemType,
  profileBarId: i.profileBarId || undefined,
  unit: toDisplayUnit(i.unit),
  colorId: i.colorId || undefined,
  manual: false,
});

// Trả hàng NCC chỉ nhận vật tư có trong kho: bỏ dòng nhập tay, mã / tên / đơn vị lấy theo kho; luôn còn một dòng
export const toReturnRows = (rows: FormRow[], items: WarehouseItem[]): FormRow[] => {
  const kept = rows.flatMap((r) => {
    const item = items.find((i) => i.id === r.itemId);
    return item ? [{ ...r, ...itemPatch(item), colorName: item.colorName || r.colorName }] : [];
  });
  return kept.length ? kept : [newRow()];
};

/** Trả hàng NCC: đơn giá là giá vốn hiện tại, chỉ tính khi hiển thị, không ghi vào dòng */
export const withCostPrice = (rows: FormRow[], items: WarehouseItem[]): FormRow[] =>
  rows.map((r) => ({ ...r, unitPrice: items.find((i) => i.id === r.itemId)?.costPrice ?? 0 }));
