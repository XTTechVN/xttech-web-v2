'use client';

import { RotateCcw, Trash2 } from 'lucide-react';
import { Button, Chip, SearchField } from '@/components-remake';
import type { TypeFilter } from '../_hooks/use-trash-explorer';

const TYPES: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'folder', label: 'Thư mục' },
  { value: 'document', label: 'Tài liệu' },
];

interface Props {
  search: string;
  onSearch: (v: string) => void;
  typeFilter: TypeFilter;
  onType: (v: TypeFilter) => void;
  selectedCount: number;
  onClearSelection: () => void;
  onRestoreSelected: () => void;
  onPurgeSelected: () => void;
  /** Chỉ ở thư mục gốc của thùng rác mới có "Dọn sạch" */
  canEmpty: boolean;
  onEmpty: () => void;
  busy: boolean;
}

// Thanh công cụ: tìm, lọc loại mục; khi có mục được chọn thì hiện thao tác hàng loạt
export function TrashToolbar({
  search,
  onSearch,
  typeFilter,
  onType,
  selectedCount,
  onClearSelection,
  onRestoreSelected,
  onPurgeSelected,
  canEmpty,
  onEmpty,
  busy,
}: Props) {
  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <SearchField value={search} onChange={onSearch} label="Tìm mục đã xóa" placeholder="Tìm theo mã, tên, thư mục, người xóa..." />
        {canEmpty && (
          <Button variant="outline" icon={<Trash2 size={16} />} iconOnly="mobile" className="ml-auto flex-none" disabled={busy} onClick={onEmpty}>
            Dọn sạch
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo loại">
        {TYPES.map((t) => (
          <Chip key={t.value} selected={typeFilter === t.value} onClick={() => onType(t.value)}>
            {t.label}
          </Chip>
        ))}
      </div>
      {selectedCount > 0 && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-block border border-primary/20 bg-primary/5 px-3 py-2">
          <span className="mr-auto text-sm font-medium text-primary">Đã chọn {selectedCount} mục</span>
          <Button variant="outline" icon={<RotateCcw size={16} />} disabled={busy} onClick={onRestoreSelected}>
            Khôi phục
          </Button>
          <Button variant="danger" icon={<Trash2 size={16} />} disabled={busy} onClick={onPurgeSelected}>
            Xóa vĩnh viễn
          </Button>
          <Button variant="outline" onClick={onClearSelection}>
            Bỏ chọn
          </Button>
        </div>
      )}
    </div>
  );
}
