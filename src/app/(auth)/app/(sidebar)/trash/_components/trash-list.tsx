'use client';

import { File, Folder, MoreVertical } from 'lucide-react';
import { DataTable, Tag, type Column } from '@/components-remake';
import type { TrashItem } from '@/types';
import { itemKey } from '../_utils/trash-helpers';

export const kindLabel = (i: TrashItem) => (i.itemType === 'folder' ? 'Thư mục' : 'Tài liệu');
export const deletedDay = (i: TrashItem) => new Date(i.deletedAt).toLocaleDateString('vi-VN');
export const LeftTag = ({ i }: { i: TrashItem }) => <Tag tone={i.daysLeft <= 3 ? 'red' : 'slate'}>{`Còn ${i.daysLeft} ngày`}</Tag>;

interface Props {
  rows: TrashItem[];
  selected: Set<string>;
  onToggle: (i: TrashItem) => void;
  onToggleAll: () => void;
  /** Mở vào thư mục đã xóa để xem các mục bên trong */
  onOpenFolder: (i: TrashItem) => void;
  /** Mở menu thao tác (chuột phải, hoặc nút ba chấm cho điện thoại và bàn phím) */
  onMenu: (i: TrashItem, x: number, y: number) => void;
}

function Title({ i, onOpenFolder }: { i: TrashItem; onOpenFolder: (i: TrashItem) => void }) {
  const Icon = i.itemType === 'folder' ? Folder : File;
  const inner = (
    <>
      <Icon size={16} aria-hidden="true" className="flex-none text-slate-500" />
      <span className="truncate" title={i.title}>
        {i.title}
      </span>
    </>
  );
  return i.itemType === 'folder' ? (
    <button
      type="button"
      aria-label={`Mở thư mục ${i.title}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpenFolder(i);
      }}
      className="flex min-h-9 max-w-full cursor-pointer items-center gap-2 text-left text-sm font-semibold text-primary md:hover:underline"
    >
      {inner}
    </button>
  ) : (
    <span className="flex min-h-9 max-w-full items-center gap-2 text-sm font-semibold text-slate-900">{inner}</span>
  );
}

function MenuButton({ i, onMenu }: { i: TrashItem; onMenu: Props['onMenu'] }) {
  return (
    <button
      type="button"
      aria-label={`Thao tác với ${i.title}`}
      onClick={(e) => {
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        onMenu(i, r.right - 256, r.bottom);
      }}
      className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 active:bg-slate-900/10 md:size-9 md:hover:bg-slate-900/10"
    >
      <MoreVertical size={16} aria-hidden="true" />
    </button>
  );
}

export function TrashList({ rows, selected, onToggle, onToggleAll, onOpenFolder, onMenu }: Props) {
  const count = rows.filter((i) => selected.has(itemKey(i))).length;

  const columns: Column<TrashItem>[] = [
    { key: 'title', header: 'Mục đã xóa', className: 'max-w-0', render: (i) => <Title i={i} onOpenFolder={onOpenFolder} /> },
    { key: 'code', header: 'Mã', className: 'w-40 whitespace-nowrap', render: (i) => <Tag tone="blue">{i.code || '–'}</Tag> },
    { key: 'kind', header: 'Loại', className: 'w-28', wide: true, render: (i) => <Tag tone="violet">{kindLabel(i)}</Tag> },
    { key: 'by', header: 'Người xóa', className: 'w-44 max-w-44 truncate', wide: true, render: (i) => i.deletedByName },
    { key: 'at', header: 'Ngày xóa', className: 'w-28 whitespace-nowrap', render: deletedDay },
    { key: 'left', header: 'Thời hạn', className: 'w-32', render: (i) => <LeftTag i={i} /> },
    { key: 'menu', header: '', className: 'w-14', render: (i) => <MenuButton i={i} onMenu={onMenu} /> },
  ];

  return (
    <DataTable
      caption="Danh sách mục đã xóa. Chọn nhiều dòng để khôi phục hoặc xóa hàng loạt; bấm chuột phải để mở menu thao tác."
      rows={rows}
      rowKey={itemKey}
      columns={columns}
      selection={{
        isSelected: (i) => selected.has(itemKey(i)),
        onToggle,
        allSelected: rows.length > 0 && count === rows.length,
        partial: count > 0 && count < rows.length,
        onToggleAll,
      }}
      onContextMenu={(i, e) => {
        e.preventDefault();
        e.stopPropagation();
        onMenu(i, e.clientX, e.clientY);
      }}
      card={(i) => (
        <div className="flex min-w-0 items-start gap-1">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Title i={i} onOpenFolder={onOpenFolder} />
            <p className="flex flex-wrap items-center gap-1.5">
              <Tag tone="blue">{i.code || '–'}</Tag>
              <Tag tone="violet">{kindLabel(i)}</Tag>
              <LeftTag i={i} />
            </p>
            <p className="truncate text-xs text-slate-500">
              {i.deletedByName} · {deletedDay(i)}
            </p>
          </div>
          <MenuButton i={i} onMenu={onMenu} />
        </div>
      )}
    />
  );
}
