import type { DocumentCategory, DocumentItem, TrashItem } from '@/types';
import { toExplorerItemKey } from '@/hooks';

const RETENTION_DAYS = 30;

export interface TrashBreadcrumbNode {
  id: number;
  name: string;
}

export const itemKey = (i: TrashItem) => toExplorerItemKey(i.itemType, i.id);
export const itemName = (i: TrashItem) => i.title || i.fileName || 'Không có tên';

export function calculateDaysLeft(deletedAt?: string | null): number {
  if (!deletedAt) return RETENTION_DAYS;
  const t = new Date(deletedAt).getTime();
  if (Number.isNaN(t)) return RETENTION_DAYS;
  return Math.max(0, Math.floor(RETENTION_DAYS - (Date.now() - t) / 86_400_000));
}

export interface TrashFolderContext {
  currentFolder: DocumentCategory | null;
  parentFolder: DocumentCategory | null;
  breadcrumbs: TrashBreadcrumbNode[];
  subFolders: DocumentCategory[];
}

const NONE: TrashFolderContext = { currentFolder: null, parentFolder: null, breadcrumbs: [], subFolders: [] };

// Tìm thư mục đang xem trong cây thùng rác: thư mục cha, đường dẫn từ gốc và các thư mục con
export function findTrashFolderContext(nodes: DocumentCategory[], targetId: number | null): TrashFolderContext {
  if (targetId === null) return NONE;
  const walk = (list: DocumentCategory[], parent: DocumentCategory | null, trail: TrashBreadcrumbNode[]): TrashFolderContext | null => {
    for (const node of list) {
      const next = [...trail, { id: node.id, name: node.name }];
      if (node.id === targetId) return { currentFolder: node, parentFolder: parent, breadcrumbs: next, subFolders: node.children ?? [] };
      const hit = node.children?.length ? walk(node.children, node, next) : null;
      if (hit) return hit;
    }
    return null;
  };
  return walk(nodes, null, []) ?? NONE;
}

export function mapCategoryToTrashItem(cat: DocumentCategory, parentName: string | null): TrashItem {
  const deletedAt = cat.deletedAt || cat.updatedAt || cat.createdAt || new Date().toISOString();
  return {
    id: cat.id,
    itemType: 'folder',
    code: cat.code || '',
    title: cat.name,
    categoryId: cat.parentId ?? null,
    categoryName: parentName,
    documentType: null,
    fileName: null,
    filePath: null,
    fileSize: null,
    deletedAt,
    deletedByName: cat.createdByName || 'Tôi',
    daysLeft: calculateDaysLeft(deletedAt),
  };
}

export function mapDocumentToTrashItem(doc: DocumentItem, folderName: string | null): TrashItem {
  const deletedAt = doc.deletedAt || doc.updatedAt || doc.createdAt || new Date().toISOString();
  const ver = doc.currentVersion;
  return {
    id: doc.id,
    itemType: 'document',
    code: doc.code || '',
    title: doc.title,
    categoryId: doc.categoryId ?? null,
    categoryName: folderName || doc.category?.name || null,
    documentType: doc.documentType || null,
    fileName: ver?.fileName || null,
    filePath: ver?.filePath || null,
    fileSize: ver?.fileSize ?? null,
    deletedAt,
    deletedByName: doc.createdBy?.fullName || 'Tôi',
    daysLeft: calculateDaysLeft(deletedAt),
  };
}
