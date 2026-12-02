'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  ConfirmDelete,
  DataTable,
  FilterDrawer,
  IconAction,
  SearchField,
  TabState,
  Tag,
  type Column,
} from '@/components-remake';
import { deleteCostItem } from '@/actions';
import { COST_FLOW_TYPE_MAP, COST_GROUP_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { CostItem } from '@/types';
import { includesSearchText, showErrorToast, showSuccessToast } from '@/utils';
import { COST_ITEM_FILTER_GROUPS } from './settings.constants';

interface CostItemsSectionProps {
  costItems: CostItem[];
  onRefreshMaster: () => Promise<void> | void;
  onCreateCostItem: () => void;
  onEditCostItem: (item: CostItem) => void;
}

function FlowTag({ item }: { item: CostItem }) {
  const meta = COST_FLOW_TYPE_MAP[item.flowType];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel || item.flowType}</Tag>;
}

function GroupTag({ item }: { item: CostItem }) {
  const meta = COST_GROUP_MAP[item.costGroup];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel || item.costGroup}</Tag>;
}

function DeductibleTag({ item }: { item: CostItem }) {
  return (
    <Tag tone={item.defaultIsTaxDeductible ? 'green' : 'amber'}>
      {item.defaultIsTaxDeductible ? 'Được trừ' : 'Loại B4'}
    </Tag>
  );
}

function StatusTag({ item }: { item: CostItem }) {
  return <Tag tone={item.isActive ? 'green' : 'slate'}>{item.isActive ? 'Đang dùng' : 'Ngưng'}</Tag>;
}

export function CostItemsSection({
  costItems,
  onRefreshMaster,
  onCreateCostItem,
  onEditCostItem,
}: CostItemsSectionProps) {
  const canManage = useCan().can('finance_setting:manage');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const flowFilter = filters.flow || undefined;
  const groupFilter = filters.group || undefined;
  const [deletingItem, setDeletingItem] = useState<CostItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () =>
      costItems.filter((item) => {
        if (
          search.trim() &&
          !includesSearchText(item.code, search) &&
          !includesSearchText(item.name, search)
        ) {
          return false;
        }
        if (flowFilter && item.flowType !== flowFilter) return false;
        if (groupFilter && item.costGroup !== groupFilter) return false;
        return true;
      }),
    [costItems, search, flowFilter, groupFilter],
  );

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await deleteCostItem(deletingItem.id);
      showSuccessToast(`Đã xóa khoản mục ${deletingItem.name}`);
      setDeletingItem(null);
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa khoản mục chi phí');
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<CostItem>[] = [
    {
      key: 'code',
      header: 'Mã KM',
      colClassName: 'w-[14%]',
      className: 'break-all font-mono font-bold text-primary',
      render: (item) => item.code,
    },
    {
      key: 'name',
      header: 'Tên khoản mục',
      render: (item) => (
        <span className="block truncate font-semibold text-slate-900" title={item.name}>
          {item.name}
        </span>
      ),
    },
    {
      key: 'flow',
      header: 'Loại',
      colClassName: 'w-[10%]',
      className: 'px-2',
      render: (item) => <FlowTag item={item} />,
    },
    {
      key: 'group',
      header: 'Nhóm giá thành',
      colClassName: 'w-[15%]',
      className: 'px-2',
      render: (item) => <GroupTag item={item} />,
    },
    {
      key: 'deductible',
      header: 'Mặc định TNDN',
      wide: true,
      colClassName: 'w-[11%]',
      className: 'px-2 text-center',
      render: (item) => <DeductibleTag item={item} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      wide: true,
      colClassName: 'w-[10%]',
      className: 'px-2 text-center',
      render: (item) => <StatusTag item={item} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[9%]',
      className: 'px-2 text-right',
      render: (item) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canManage && (
            <>
              <IconAction label="Sửa khoản mục" onClick={() => onEditCostItem(item)}>
                <Edit3 size={16} />
              </IconAction>
              <IconAction label="Xóa khoản mục" danger onClick={() => setDeletingItem(item)}>
                <Trash2 size={16} />
              </IconAction>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <SearchField
            label="Tìm khoản mục chi phí"
            placeholder="Tìm mã hoặc tên khoản mục chi phí..."
            value={search}
            onChange={setSearch}
          />
          <FilterDrawer groups={COST_ITEM_FILTER_GROUPS} value={filters} onChange={setFilters} />
        </div>
        {canManage && (
          <Button icon={<Plus size={16} />} onClick={onCreateCostItem}>
            Thêm khoản mục
          </Button>
        )}
      </div>

      <TabState loading={false} empty={filtered.length === 0} emptyText="Không có khoản mục chi phí nào phù hợp.">
        <DataTable
          caption="Danh mục khoản mục chi phí và thu nhập"
          rows={filtered}
          rowKey={(item) => item.id}
          columns={columns}
          tableClassName="min-w-[56rem] xl:min-w-[68rem]"
          card={(item) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-sm font-bold text-primary">{item.code}</span>
                <StatusTag item={item} />
              </div>
              <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{item.name}</div>
              <div className="flex flex-wrap gap-1">
                <FlowTag item={item} />
                <GroupTag item={item} />
                <DeductibleTag item={item} />
              </div>
            </div>
          )}
          cardActions={
            canManage
              ? (item) => (
                  <>
                    <Button variant="outline" icon={<Edit3 size={16} />} onClick={() => onEditCostItem(item)}>
                      Sửa
                    </Button>
                    <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setDeletingItem(item)}>
                      Xóa
                    </Button>
                  </>
                )
              : undefined
          }
          footer={{
            cells: { name: `Tổng cộng ${filtered.length} khoản mục chi phí / thu nhập` },
            card: `Tổng cộng ${filtered.length} khoản mục chi phí / thu nhập`,
          }}
        />
      </TabState>

      <ConfirmDelete
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Xóa khoản mục chi phí"
        pending={deleting}
        onConfirm={handleConfirmDelete}
      >
        Xác nhận xóa khoản mục <strong>{deletingItem?.name}</strong> ({deletingItem?.code})?
      </ConfirmDelete>
    </div>
  );
}
