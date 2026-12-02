'use client';

import React, { useState } from 'react';
import { Boxes, ChevronLeft, ChevronRight, Landmark, Plus, TrendingDown, Wallet } from 'lucide-react';
import {
  FixedAssetDetailDrawer,
  FixedAssetReconcilePanel,
} from '@/components/finance/fixed-asset';
import {
  Button,
  FilterDrawer,
  SearchField,
  StatGrid,
  TabState,
  type StatItem,
} from '@/components-remake';
import { FIXED_ASSET_LIST_FILTER_GROUPS } from '@/config/finance-fixed-asset';
import { useCan, useDebounce } from '@/hooks';
import { useFixedAssetSummary, useFixedAssets } from '@/hooks/finance';
import type {
  FixedAsset,
  FixedAssetDepreciationState,
  FixedAssetGroup,
  FixedAssetStatus,
  FixedAssetUsageGroup,
} from '@/types';
import { formatAssetAmount } from '@/utils/finance';
import { FixedAssetActionsHost, type FixedAssetAction } from './fixed-asset-actions-host';
import { FixedAssetList, type FixedAssetListActions } from './fixed-asset-list';

const PAGE_SIZE = 20;

export interface FixedAssetsSectionProps {
  onOpenOpeningBalance: () => void;
}

/** Tab "Tài sản cố định" trong Thiết lập: đối soát, thống kê, danh sách và các thao tác khai báo */
export function FixedAssetsSection({ onOpenOpeningBalance }: FixedAssetsSectionProps) {
  const canManage = useCan().can('finance_asset:manage');
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [offset, setOffset] = useState(0);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [action, setAction] = useState<FixedAssetAction | null>(null);

  const list = useFixedAssets({
    search: keyword || undefined,
    assetGroup: (filters.assetGroup || undefined) as FixedAssetGroup | undefined,
    usageGroup: (filters.usageGroup || undefined) as FixedAssetUsageGroup | undefined,
    status: (filters.status || undefined) as FixedAssetStatus | undefined,
    depreciationState: (filters.depreciationState || undefined) as FixedAssetDepreciationState | undefined,
    limit: PAGE_SIZE,
    offset,
  });
  const summary = useFixedAssetSummary().data;
  const assets = list.data?.items ?? [];
  const total = list.data?.meta.total ?? 0;
  const hasFilter = keyword !== '' || Object.values(filters).some(Boolean);

  const stats: StatItem[] = [
    {
      label: 'Số tài sản',
      value: summary?.assetCount ?? 0,
      icon: Boxes,
      hint: summary ? `${summary.activeCount} đang dùng, ${summary.disposedCount} đã thanh lý` : undefined,
    },
    {
      label: 'Tổng nguyên giá',
      value: summary?.totalOriginalCost ?? 0,
      display: summary ? formatAssetAmount(summary.totalOriginalCost) : '—',
      icon: Landmark,
    },
    {
      label: 'Hao mòn lũy kế',
      value: summary?.totalAccumulated ?? 0,
      display: summary ? formatAssetAmount(summary.totalAccumulated) : '—',
      icon: TrendingDown,
      hint: summary ? `${summary.fullyDepreciatedCount} tài sản đã hết khấu hao` : undefined,
    },
    {
      label: 'Giá trị còn lại',
      value: summary?.totalBookValue ?? 0,
      display: summary ? formatAssetAmount(summary.totalBookValue) : '—',
      icon: Wallet,
    },
  ];

  const actions: FixedAssetListActions = {
    onOpen: (asset: FixedAsset) => setDetailId(asset.id),
    onEdit: (asset) => setAction({ type: 'form', asset }),
    onAdjust: (asset) => setAction({ type: 'adjust', asset }),
    onDispose: (asset) => setAction({ type: 'dispose', asset }),
    onReverseDisposal: (asset) => setAction({ type: 'reverse', asset }),
    onDelete: (asset) => setAction({ type: 'delete', asset }),
  };

  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + PAGE_SIZE, total);

  return (
    <div className="space-y-4">
      <FixedAssetReconcilePanel onOpenOpeningBalance={onOpenOpeningBalance} />

      <StatGrid items={stats} columns={4} />

      <div className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 items-center gap-2">
            <SearchField
              label="Tìm tài sản cố định"
              placeholder="Tìm theo mã hoặc tên tài sản..."
              value={search}
              onChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
            <FilterDrawer
              groups={FIXED_ASSET_LIST_FILTER_GROUPS}
              value={filters}
              onChange={(next) => {
                setFilters(next);
                setOffset(0);
              }}
            />
          </div>
          {canManage && (
            <Button icon={<Plus size={16} />} onClick={() => setAction({ type: 'form', asset: null })}>
              Thêm tài sản
            </Button>
          )}
        </div>

        <TabState
          loading={list.isLoading}
          error={list.isError}
          onRetry={() => list.refetch()}
          empty={assets.length === 0}
          emptyText={
            hasFilter
              ? 'Không có tài sản cố định nào phù hợp bộ lọc.'
              : 'Chưa khai báo tài sản cố định. Bấm Thêm tài sản để khai báo, hoặc nhập kèm hao mòn lũy kế nếu tài sản đã có trước khi dùng hệ thống.'
          }
        >
          <FixedAssetList assets={assets} total={total} actions={actions} />
        </TabState>

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">
              {from}–{to} / {total}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                iconOnly="mobile"
                icon={<ChevronLeft size={16} />}
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                Trang trước
              </Button>
              <Button
                variant="outline"
                iconOnly="mobile"
                icon={<ChevronRight size={16} />}
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                Trang sau
              </Button>
            </div>
          </div>
        )}
      </div>

      <FixedAssetDetailDrawer
        assetId={detailId}
        onClose={() => setDetailId(null)}
        showHistory
        renderActions={(asset) => (
          <>
            {asset._can?.update && (
              <Button variant="outline" onClick={() => setAction({ type: 'form', asset })}>
                Sửa
              </Button>
            )}
            {asset._can?.adjust && (
              <Button variant="outline" onClick={() => setAction({ type: 'adjust', asset })}>
                Điều chỉnh
              </Button>
            )}
            {asset._can?.dispose && (
              <Button onClick={() => setAction({ type: 'dispose', asset })}>Thanh lý</Button>
            )}
            {asset._can?.reverseDisposal && (
              <Button variant="outline" onClick={() => setAction({ type: 'reverse', asset })}>
                Hủy thanh lý
              </Button>
            )}
          </>
        )}
      />

      <FixedAssetActionsHost action={action} onClose={() => setAction(null)} onSwitch={setAction} />
    </div>
  );
}
