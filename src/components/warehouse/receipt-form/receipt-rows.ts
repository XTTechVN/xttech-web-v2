import type { WarehouseItem, WarehouseItemType, WarehouseReceiptItemCreatePayload } from '@/types';
import { toDisplayUnit } from '../utils/unit-mapping';

/** Dòng chọn từ thư viện; còn liên kết thì vẫn đổi màu được, kể cả khi đã chuyển sang vật tư trong kho */
export type LibraryLink =
  | { kind: 'profile'; profileBarId: number; colorId?: number; colorRequired: boolean }
  | { kind: 'accessory'; accessoryId: number };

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
  library?: LibraryLink;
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
  library: undefined,
});

/** Nhập tay hoặc sửa mã: bỏ liên kết với vật tư kho, thanh, màu và thư viện */
export const UNLINKED: Partial<FormRow> = {
  itemId: undefined,
  itemType: undefined,
  profileBarId: undefined,
  colorId: undefined,
  library: undefined,
  manual: true,
};

export const needsLibraryColor = (r: FormRow) => r.library?.kind === 'profile' && r.library.colorRequired && !r.library.colorId;

// Dòng có sẵn (mua bù): giữ đúng màu của nhu cầu, kể cả để trống
export const toInitialRows = (initialItems: WarehouseReceiptItemCreatePayload[] | undefined, items: WarehouseItem[]): FormRow[] => {
  if (!initialItems?.length) return [newRow()];
  return initialItems.map((it) => {
    const m = items.find((i) => i.itemCode === it.itemCode);
    return newRow({
      itemId: it.itemId || m?.id,
      itemCode: it.itemCode,
      itemName: it.itemName,
      itemType: it.itemType || m?.itemType || 'profile',
      profileBarId: it.profileBarId || m?.profileBarId || undefined,
      unit: toDisplayUnit(it.unit || m?.unit || 'bar'),
      colorId: it.colorId || m?.colorId,
      colorName: it.colorName || '',
      quantity: it.quantity,
      unitPrice: it.unitPrice || m?.costPrice || 0,
      note: it.note,
      manual: !(it.itemId || m),
    });
  });
};

// Phiếu xuất chỉ nhận vật tư trong kho: bỏ dòng thư viện chưa có trong kho; luôn còn một dòng
export const toExportRows = (rows: FormRow[]): FormRow[] => {
  const kept = rows.flatMap((r) => {
    if (!r.library) return [r];
    return r.itemId ? [{ ...r, library: undefined }] : [];
  });
  return kept.length ? kept : [newRow()];
};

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
