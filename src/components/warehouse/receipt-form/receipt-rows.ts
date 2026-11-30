import type { WarehouseItemType } from '@/types';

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
