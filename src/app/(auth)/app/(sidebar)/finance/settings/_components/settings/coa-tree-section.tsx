'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, ConfirmDelete, FilterDrawer, SearchField } from '@/components-remake';
import { deleteAccount } from '@/actions';
import { useCan } from '@/hooks';
import type { Account, AccountCategory } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import {
  buildAccountTree,
  collectExpandableAccountIds,
  filterAccountTree,
  flattenVisibleTree,
} from '../../_utils';
import { CoaTreeTable } from './coa-tree-table';
import { COA_FILTER_GROUPS } from './settings.constants';

interface CoaTreeSectionProps {
  accounts: Account[];
  onRefreshMaster: () => Promise<void> | void;
  onCreateAccount: (parentAccount?: Account) => void;
  onEditAccount: (account: Account) => void;
}

export function CoaTreeSection({
  accounts,
  onRefreshMaster,
  onCreateAccount,
  onEditAccount,
}: CoaTreeSectionProps) {
  const canManage = useCan().can('finance_setting:manage');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const categoryFilter = filters.category || undefined;
  const postableFilter = filters.postable || undefined;
  const activeFilter = filters.active || undefined;
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => {
    const tree = buildAccountTree(accounts);
    return new Set(tree.map((node) => node.id));
  });
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);

  const tree = useMemo(() => buildAccountTree(accounts), [accounts]);

  const filteredTree = useMemo(
    () =>
      filterAccountTree(tree, search, {
        category: categoryFilter as AccountCategory | undefined,
        isPostable: postableFilter === undefined ? undefined : postableFilter === 'true',
        isActive: activeFilter === undefined ? undefined : activeFilter === 'true',
      }),
    [tree, search, categoryFilter, postableFilter, activeFilter],
  );

  const hasActiveFilter = Boolean(
    search.trim() || categoryFilter || postableFilter !== undefined || activeFilter !== undefined,
  );

  const effectiveExpandedIds = useMemo(() => {
    if (hasActiveFilter) {
      return new Set(collectExpandableAccountIds(filteredTree));
    }
    return expandedIds;
  }, [hasActiveFilter, filteredTree, expandedIds]);

  const rows = useMemo(
    () => flattenVisibleTree(filteredTree, effectiveExpandedIds),
    [filteredTree, effectiveExpandedIds],
  );

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingAccount) return;
    setDeleting(true);
    try {
      await deleteAccount(deletingAccount.id);
      showSuccessToast(`Đã xóa tài khoản ${deletingAccount.accountCode}`);
      setDeletingAccount(null);
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa tài khoản kế toán');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <SearchField
            label="Tìm tài khoản kế toán"
            placeholder="Tìm số hiệu TK, tên tài khoản..."
            value={search}
            onChange={setSearch}
          />
          <FilterDrawer groups={COA_FILTER_GROUPS} value={filters} onChange={setFilters} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setExpandedIds(new Set(collectExpandableAccountIds(tree)))}>
            Mở rộng hết
          </Button>
          <Button variant="outline" onClick={() => setExpandedIds(new Set())}>
            Thu gọn hết
          </Button>
          {canManage && (
            <Button icon={<Plus size={16} />} onClick={() => onCreateAccount()}>
              Thêm tài khoản
            </Button>
          )}
        </div>
      </div>

      <CoaTreeTable
        rows={rows}
        onToggleExpand={toggleExpand}
        onCreateAccount={onCreateAccount}
        onEditAccount={onEditAccount}
        onDeleteAccount={setDeletingAccount}
      />

      <ConfirmDelete
        isOpen={Boolean(deletingAccount)}
        onClose={() => setDeletingAccount(null)}
        title="Xóa tài khoản kế toán"
        pending={deleting}
        onConfirm={handleConfirmDelete}
      >
        Xác nhận xóa tài khoản{' '}
        <strong>
          {deletingAccount?.accountCode} - {deletingAccount?.name}
        </strong>
        ?
      </ConfirmDelete>
    </div>
  );
}
