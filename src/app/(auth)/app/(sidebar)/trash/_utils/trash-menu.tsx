import { CheckSquare, Eye, FolderOpen, RotateCcw, Trash2, XCircle } from 'lucide-react';
import type { MenuItem } from '@/components/context-panel';
import type { TrashItem } from '@/types';
import { itemName } from './trash-helpers';

interface Params {
  /** Các mục thao tác (một mục, hoặc cả lựa chọn khi bấm chuột phải lên mục đang được chọn); null = bấm vào vùng trống */
  targets: TrashItem[] | null;
  rowCount: number;
  selectedCount: number;
  canEmpty: boolean;
  onOpenFolder: (i: TrashItem) => void;
  onDetail: (i: TrashItem) => void;
  onRestore: (items: TrashItem[]) => void;
  onPurge: (items: TrashItem[]) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onEmpty: () => void;
}

const I = 16;

export function buildTrashMenu(p: Params): { title?: string; items: MenuItem[] } {
  if (!p.targets) {
    const items: MenuItem[] = [];
    if (p.rowCount > 0) items.push({ label: 'Chọn tất cả', icon: <CheckSquare size={I} />, shortcut: 'Ctrl+A', onClick: p.onSelectAll });
    if (p.selectedCount > 0) items.push({ label: 'Bỏ chọn', icon: <XCircle size={I} />, shortcut: 'Esc', onClick: p.onClearSelection });
    if (p.canEmpty && p.rowCount > 0) items.push({ label: 'Dọn sạch thùng rác', icon: <Trash2 size={I} />, danger: true, onClick: p.onEmpty });
    return { title: 'Thùng rác', items };
  }
  const t = p.targets;
  if (t.length > 1) {
    return {
      title: `Đã chọn ${t.length} mục`,
      items: [
        { label: `Khôi phục ${t.length} mục`, icon: <RotateCcw size={I} />, onClick: () => p.onRestore(t) },
        { label: `Xóa vĩnh viễn ${t.length} mục`, icon: <Trash2 size={I} />, shortcut: 'Del', danger: true, onClick: () => p.onPurge(t) },
      ],
    };
  }
  const i = t[0];
  const items: MenuItem[] = [];
  if (i.itemType === 'folder')
    items.push({ label: 'Mở thư mục', icon: <FolderOpen size={I} />, shortcut: 'Enter', onClick: () => p.onOpenFolder(i) });
  items.push(
    { label: 'Xem chi tiết', icon: <Eye size={I} />, dividerAfter: true, onClick: () => p.onDetail(i) },
    { label: 'Khôi phục', icon: <RotateCcw size={I} />, onClick: () => p.onRestore([i]) },
    { label: 'Xóa vĩnh viễn', icon: <Trash2 size={I} />, shortcut: 'Del', danger: true, onClick: () => p.onPurge([i]) },
  );
  return { title: itemName(i), items };
}
