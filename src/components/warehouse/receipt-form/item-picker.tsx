'use client';

import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Select } from '@/components-remake';
import type { SelectOption } from '@/components-remake/select';
import type { WarehouseItem } from '@/types';
import { num } from '../utils/format';
import { toDisplayUnit } from '../utils/unit-mapping';

interface Props {
  /** Số thứ tự dòng, bắt đầu từ 1 */
  rowNumber: number;
  items: WarehouseItem[];
  selectedId?: number;
  /** Mục thư viện (chỉ phiếu nhập) và mục dòng này đang chọn */
  libraryOptions?: SelectOption[];
  libraryValue?: string;
  /** Dòng đang nhập tay vật tư chưa có trong kho */
  manual?: boolean;
  /** false = chỉ chọn được vật tư đã có trong kho */
  allowManual?: boolean;
  onPick: (item: WarehouseItem) => void;
  onPickLibrary?: (value: string) => void;
  onManual: () => void;
  /** Có thì cuối danh sách luôn có "+ Thêm thanh profile / phụ kiện mới" (chỉ phiếu nhập, có quyền tạo danh mục) */
  onAddNew?: (kind: 'profile' | 'accessory') => void;
}

const ADD_PROFILE = '__add:profile';
const ADD_ACCESSORY = '__add:accessory';
const ADD_OPTIONS = [
  { value: ADD_PROFILE, label: 'Thêm thanh profile mới', icon: <Plus size={16} className="flex-none text-primary" /> },
  { value: ADD_ACCESSORY, label: 'Thêm phụ kiện mới', icon: <Plus size={16} className="flex-none text-primary" /> },
];

// Ô chọn vật tư (kho, thêm thư viện ở phiếu nhập) có tìm theo tên hoặc mã (menu thả xuống; điện thoại là ngăn kéo từ đáy).
// Đã chọn thì có thêm lựa chọn chuyển sang nhập tay để mở khóa ô mã và tên.
export function ItemPicker({ rowNumber, items, selectedId, libraryOptions, libraryValue, manual, allowManual = true, onPick, onPickLibrary, onManual, onAddNew }: Props) {
  const options = useMemo(
    () => [
      ...items.map((i) => ({
        value: String(i.id),
        label: i.itemName,
        hint: `${i.itemCode} · Khả dụng ${num(i.availableStock)} ${toDisplayUnit(i.unit)}`,
      })),
      ...(libraryOptions ?? []),
    ],
    [items, libraryOptions],
  );
  const value = libraryValue ?? (selectedId ? String(selectedId) : '');

  return (
    <Select
      label={`Vật tư dòng ${rowNumber}`}
      labelClassName="lg:sr-only"
      menuMinWidth={560}
      menuMaxHeight={400}
      searchable
      placeholder={manual ? 'Nhập tay' : 'Tìm vật tư...'}
      clearLabel={allowManual && value ? 'Nhập tay vật tư mới' : undefined}
      value={value}
      options={options}
      pinned={onAddNew ? ADD_OPTIONS : undefined}
      onChange={(v) => {
        if (!v) return onManual();
        if (v === ADD_PROFILE) return onAddNew?.('profile');
        if (v === ADD_ACCESSORY) return onAddNew?.('accessory');
        const item = items.find((i) => String(i.id) === v);
        if (item) onPick(item);
        else onPickLibrary?.(v);
      }}
    />
  );
}
