'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDocuments, getTrashCategoryTree, getTrashItems } from '@/actions';
import { useCan, useExplorerSelection } from '@/hooks';
import type { DocumentCategory, DocumentItem, TrashItem, TrashItemType } from '@/types';
import { DOC_QUERY_KEYS, includesSearchText } from '@/utils';
import { findTrashFolderContext, itemKey, mapCategoryToTrashItem, mapDocumentToTrashItem } from '../_utils/trash-helpers';

export type TypeFilter = 'all' | TrashItemType;

// Duyệt thùng rác theo cây thư mục: mục gốc, thư mục con, tài liệu trong thư mục; tìm, lọc loại và chọn nhiều
export function useTrashExplorer() {
  const { can, isReady } = useCan();
  const enabled = isReady && can('trash:read');
  const [folderId, setFolderId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const root = useQuery<TrashItem[]>({ queryKey: DOC_QUERY_KEYS.trash.items, queryFn: getTrashItems, enabled });
  const tree = useQuery<DocumentCategory[]>({ queryKey: DOC_QUERY_KEYS.trash.tree, queryFn: getTrashCategoryTree, enabled });
  const ctx = useMemo(() => findTrashFolderContext(tree.data ?? [], folderId), [tree.data, folderId]);
  // Thư mục đang xem đã biến mất khỏi cây (đã khôi phục hoặc xóa hẳn) thì quay về gốc
  const activeId = folderId !== null && !tree.isLoading && !ctx.currentFolder ? null : folderId;

  const folderDocs = useQuery({
    queryKey: DOC_QUERY_KEYS.trash.folderDocs(activeId),
    queryFn: () => getDocuments({ isDeleted: true, categoryId: activeId ?? undefined, limit: 1000 }),
    enabled: enabled && activeId !== null && can('document:read'),
  });

  const items = useMemo<TrashItem[]>(() => {
    if (activeId === null) return root.data ?? [];
    const where = ctx.currentFolder?.name || 'Thùng rác';
    const docs: DocumentItem[] = folderDocs.data?.items ?? [];
    return [...ctx.subFolders.map((f) => mapCategoryToTrashItem(f, where)), ...docs.map((d) => mapDocumentToTrashItem(d, where))];
  }, [activeId, root.data, ctx, folderDocs.data]);

  const rows = useMemo(() => {
    const kw = search.trim();
    return items.filter(
      (i) =>
        (typeFilter === 'all' || i.itemType === typeFilter) &&
        (!kw || [i.title, i.code, i.fileName, i.categoryName, i.deletedByName].some((v) => includesSearchText(v ?? '', kw))),
    );
  }, [items, typeFilter, search]);

  const orderedKeys = useMemo(() => rows.map(itemKey), [rows]);
  const selection = useExplorerSelection(activeId, 'trash');
  const selectedItems = useMemo(() => rows.filter((i) => selection.selectedItemKeys.has(itemKey(i))), [rows, selection.selectedItemKeys]);

  const loading = root.isLoading || tree.isLoading || (activeId !== null && folderDocs.isLoading);
  const error = root.isError || tree.isError || (activeId !== null && folderDocs.isError);
  const refetch = () => {
    void root.refetch();
    void tree.refetch();
    if (activeId !== null) void folderDocs.refetch();
  };

  return {
    ...ctx,
    folderId: activeId,
    setFolderId,
    goBack: () => setFolderId(ctx.parentFolder?.id ?? null),
    search,
    setSearch,
    typeFilter,
    setTypeFilter,
    filtered: !!(search.trim() || typeFilter !== 'all'),
    resetFilters: () => {
      setSearch('');
      setTypeFilter('all');
    },
    totalAtRoot: root.data?.length ?? 0,
    rows,
    orderedKeys,
    selection,
    selectedItems,
    loading,
    error,
    refetch,
  };
}
