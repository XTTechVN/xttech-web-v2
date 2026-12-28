'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCan } from './use-can';
import { useQueryParam } from './use-query-param';
import { useExplorerSelection } from './use-explorer-selection';
import { useDocumentModals } from './use-document-modals';
import { useDocumentBulkUpload } from './use-document-bulk-upload';
import { useDocumentExplorerActions } from './use-document-explorer-actions';
import { useAuthStore } from '@/stores';
import { getDocumentCategoryTree, getDocuments, getInboxDocuments } from '@/actions/document';
import { DOCUMENT_TYPE_MAP, DOCUMENT_STATUS_MAP, PERSONAL_DOC_TYPES } from '@/types';
import {
  DOC_QUERY_KEYS,
  collectCategoryIds,
  resolveFolderTreeContext,
  filterExplorerDocuments,
} from '@/utils';

interface UseDocumentExplorerOptions {
  tab?: 'my' | 'shared' | string | null;
  defaultFolderId?: number | null;
}

export type DocumentItemTypeFilter = 'all' | 'folder' | 'document';

export const DOCUMENT_ITEM_TYPE_OPTIONS = [
  { value: 'all', label: 'Tất cả loại mục' },
  { value: 'folder', label: 'Chỉ thư mục' },
  { value: 'document', label: 'Chỉ tài liệu' },
];

const DOCUMENT_TYPE_OPTIONS = [
  { value: '', label: 'Tất cả phân loại' },
  ...PERSONAL_DOC_TYPES.map((key) => ({
    value: key,
    label: DOCUMENT_TYPE_MAP[key]?.label || key,
  })),
];

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  ...Object.entries(DOCUMENT_STATUS_MAP).map(([key, item]) => ({ value: key, label: item.label })),
];

export function useDocumentExplorer({ tab = 'my', defaultFolderId = null }: UseDocumentExplorerOptions = {}) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const { can, isWide } = useCan();
  const canManageDocuments = isWide('document:update');

  const [currentFolderId, setCurrentFolderId] = useState<number | null>(defaultFolderId);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [filterUnreadOnly, setFilterUnreadOnly] = useState<boolean>(false);
  const [itemTypeFilter, setItemTypeFilter] = useState<DocumentItemTypeFilter>('all');

  const {
    selectedItemKeys,
    toggleSelectItem,
    selectSingleItem,
    handleItemClick,
    handleContextMenuSelect,
    selectAll,
    clearSelection,
  } = useExplorerSelection(currentFolderId, tab);

  const [urlSearch, setUrlSearch] = useQueryParam('search', '');
  // Giữ chữ đang gõ trong state cục bộ: URL cắt khoảng trắng cuối và cập nhật trễ làm mất dấu tiếng Việt (bộ gõ)
  const [search, setSearchText] = useState(urlSearch ?? '');
  const setSearch = useCallback(
    (v: string) => {
      setSearchText(v);
      setUrlSearch(v);
    },
    [setUrlSearch],
  );

  const [rawDocType, setRawDocType] = useQueryParam('type', '');
  const documentType = rawDocType || '';
  const setDocumentType = useCallback((v: string) => setRawDocType(v), [setRawDocType]);

  const [rawStatus, setRawStatus] = useQueryParam('status', '');
  const status = rawStatus || '';
  const setStatus = useCallback((v: string) => setRawStatus(v), [setRawStatus]);

  const hasActiveFilters = Boolean(search || documentType || status || itemTypeFilter !== 'all');
  const handleResetFilters = useCallback(() => {
    setSearch('');
    setDocumentType('');
    setStatus('');
    setItemTypeFilter('all');
    setFilterUnreadOnly(false);
  }, [setSearch, setDocumentType, setStatus]);

  const modals = useDocumentModals();
  const bulkUpload = useDocumentBulkUpload({ queryClient, currentFolderId });

  const {
    data: categoryTree = [],
    isLoading: isLoadingCategories,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: DOC_QUERY_KEYS.categories.tree,
    queryFn: getDocumentCategoryTree,
    enabled: can('document_category:read'),
  });

  const {
    safeCategoryTree,
    currentFolder,
    currentFolderPermission,
    parentFolder,
    subFolders,
    myFolders,
    sharedFolders,
    foldersToDisplay: rawFoldersToDisplay,
    isSharedSection,
    isDescendant,
  } = useMemo(
    () => resolveFolderTreeContext({ categoryTree, currentFolderId, tab }),
    [categoryTree, currentFolderId, tab],
  );

  const foldersToDisplay = useMemo(() => {
    if (itemTypeFilter === 'document') return [];
    if (!search?.trim()) return rawFoldersToDisplay;
    const q = search.toLowerCase().trim();
    return rawFoldersToDisplay.filter(
      (f) =>
        (f.name && f.name.toLowerCase().includes(q)) ||
        (f.code && f.code.toLowerCase().includes(q)),
    );
  }, [rawFoldersToDisplay, itemTypeFilter, search]);

  const allSharedCategoryIds = useMemo(() => collectCategoryIds(sharedFolders), [sharedFolders]);
  const allMyCategoryIds = useMemo(() => collectCategoryIds(myFolders), [myFolders]);

  const queryParams = useMemo(
    () => ({
      categoryId: currentFolderId || undefined,
      search: search?.trim() || undefined,
      documentType: documentType || undefined,
      status: status || undefined,
      limit: 1000,
    }),
    [currentFolderId, search, documentType, status],
  );

  const {
    data: documentsData,
    isLoading: isLoadingDocuments,
    refetch: refetchDocuments,
  } = useQuery({
    queryKey: DOC_QUERY_KEYS.documents.list({ ...queryParams, tab }),
    queryFn: () =>
      tab === 'shared' && currentFolderId === null
        ? getInboxDocuments(queryParams)
        : getDocuments(queryParams),
  });

  const rawDocuments = useMemo(
    () =>
      filterExplorerDocuments(
        documentsData,
        currentFolderId,
        isSharedSection,
        allSharedCategoryIds,
        allMyCategoryIds,
        currentUser,
      ),
    [documentsData, currentFolderId, isSharedSection, allSharedCategoryIds, allMyCategoryIds, currentUser],
  );

  const unreadCount = useMemo(() => rawDocuments.filter((d) => d.isRead === false).length, [rawDocuments]);
  const displayedDocuments = useMemo(() => {
    if (itemTypeFilter === 'folder') return [];
    return filterUnreadOnly ? rawDocuments.filter((d) => d.isRead === false) : rawDocuments;
  }, [rawDocuments, filterUnreadOnly, itemTypeFilter]);

  const canEditCurrentFolder = can('document:update') && (!isSharedSection || canManageDocuments || currentFolderPermission === 'edit');
  const canDeleteCurrentFolder = can('document:delete') && (!isSharedSection || canManageDocuments);
  const canCreate =
    can('document:create') &&
    (!isSharedSection ||
      canManageDocuments ||
      (Boolean(currentFolderId) && (currentFolderPermission === 'edit' || canManageDocuments)));

  const handleGoBack = useCallback(() => {
    setCurrentFolderId(parentFolder ? parentFolder.id : null);
  }, [parentFolder]);

  const explorerActions = useDocumentExplorerActions({
    queryClient,
    currentUser,
    canManageDocuments,
    isSharedSection,
    currentFolderId,
    currentFolderPermission,
    setCurrentFolderId,
    safeCategoryTree,
    isDescendant,
    foldersToDisplay,
    documents: displayedDocuments,
    allMyCategoryIds,
    canCreate,
    modals,
    selectedItemKeys,
    handleItemClick,
    handleContextMenuSelect,
    selectAll,
    clearSelection,
    handleGoBack,
    startDownloadFolder: bulkUpload.startDownloadFolder,
  });

  return {
    tab,
    currentUser,
    canManageDocuments,
    currentFolderId,
    setCurrentFolderId,
    viewMode,
    setViewMode,
    handleGoBack,
    search,
    setSearch,
    documentType,
    setDocumentType,
    documentTypeOptions: DOCUMENT_TYPE_OPTIONS,
    status,
    setStatus,
    statusOptions: STATUS_OPTIONS,
    hasActiveFilters,
    handleResetFilters,
    filterUnreadOnly,
    setFilterUnreadOnly,
    unreadCount,
    selectedItemKeys,
    toggleSelectItem,
    selectSingleItem,
    selectAll,
    clearSelection,
    modals,
    categoryTree,
    safeCategoryTree,
    isLoadingCategories,
    refetchCategories,
    currentFolder,
    currentFolderPermission,
    parentFolder,
    subFolders,
    foldersToDisplay,
    rawFoldersToDisplay,
    isSharedSection,
    allMyCategoryIds,
    allSharedCategoryIds,
    documents: displayedDocuments,
    rawDocuments,
    displayedDocuments,
    itemTypeFilter,
    setItemTypeFilter,
    itemTypeOptions: DOCUMENT_ITEM_TYPE_OPTIONS,
    isLoadingDocuments,
    refetchDocuments,
    canEditCurrentFolder,
    canDeleteCurrentFolder,
    canCreate,
    ...bulkUpload,
    ...explorerActions,
  };
}

export type DocumentExplorerHook = ReturnType<typeof useDocumentExplorer>;
