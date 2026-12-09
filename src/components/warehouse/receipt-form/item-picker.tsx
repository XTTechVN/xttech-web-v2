'use client';

import { useMemo } from 'react';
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
}

// Ô chọn vật tư (kho, thêm thư viện ở phiếu nhập) có tìm theo tên hoặc mã (menu thả xuống; điện thoại là ngăn kéo từ đáy).
// Đã chọn thì có thêm lựa chọn chuyển sang nhập tay để mở khóa ô mã và tên.
export function ItemPicker({ rowNumber, items, selectedId, libraryOptions, libraryValue, manual, allowManual = true, onPick, onPickLibrary, onManual }: Props) {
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
      searchable
      placeholder={manual ? 'Nhập tay' : 'Tìm vật tư...'}
      clearLabel={allowManual && value ? 'Nhập tay vật tư mới' : undefined}
      value={value}
      options={options}
      onChange={(v) => {
        if (!v) return onManual();
        const item = items.find((i) => String(i.id) === v);
        if (item) onPick(item);
        else onPickLibrary?.(v);
      }}
    />
  );
}
