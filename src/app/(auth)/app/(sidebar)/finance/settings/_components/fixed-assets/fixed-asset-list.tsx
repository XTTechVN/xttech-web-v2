'use client';

import React from 'react';
import { Archive, Edit3, SlidersHorizontal, Trash2, Undo2 } from 'lucide-react';
import { FixedAssetStatusTags } from '@/components/finance/fixed-asset';
import { Button, DataTable, IconAction, type Column } from '@/components-remake';
import { FIXED_ASSET_GROUP_MAP } from '@/config/finance-fixed-asset';
import type { FixedAsset } from '@/types';
import { formatAssetAmount } from '@/utils/finance';

export interface FixedAssetListActions {
  onOpen: (asset: FixedAsset) => void;
  onEdit: (asset: FixedAsset) => void;
  onAdjust: (asset: FixedAsset) => void;
  onDispose: (asset: FixedAsset) => void;
  onReverseDisposal: (asset: FixedAsset) => void;
  onDelete: (asset: FixedAsset) => void;
}

interface RowAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

/** Các thao tác khả dụng trên một dòng: chỉ đọc cờ `_can` của backend, không tự suy luận */
function getRowActions(asset: FixedAsset, a: FixedAssetListActions): RowAction[] {
  const can = asset._can;
  const actions: RowAction[] = [];
  if (can?.update) actions.push({ key: 'edit', label: 'Sửa', icon: <Edit3 size={16} />, onClick: () => a.onEdit(asset) });
  if (can?.adjust) {
    actions.push({ key: 'adjust', label: 'Điều chỉnh', icon: <SlidersHorizontal size={16} />, onClick: () => a.onAdjust(asset) });
  }
  if (can?.dispose) actions.push({ key: 'dispose', label: 'Thanh lý', icon: <Archive size={16} />, onClick: () => a.onDispose(asset) });
  if (can?.reverseDisposal) {
    actions.push({ key: 'reverse', label: 'Hủy thanh lý', icon: <Undo2 size={16} />, onClick: () => a.onReverseDisposal(asset) });
  }
  if (can?.delete) {
    actions.push({ key: 'delete', label: 'Xóa', icon: <Trash2 size={16} />, danger: true, onClick: () => a.onDelete(asset) });
  }
  return actions;
}

const groupLabel = (asset: FixedAsset) => FIXED_ASSET_GROUP_MAP[asset.assetGroup]?.label ?? asset.assetGroup;
const NUM = 'whitespace-nowrap px-2 text-right font-mono tabular-nums';

interface Props {
  assets: FixedAsset[];
  total: number;
  actions: FixedAssetListActions;
}

/** Bảng từ 1024px, thẻ gọn dưới 1024px; nút thao tác theo `_can` */
export function FixedAssetList({ assets, total, actions }: Props) {
  const columns: Column<FixedAsset>[] = [
    {
      key: 'code',
      header: 'Mã TS',
      colClassName: 'w-[12%]',
      className: 'break-all font-mono font-bold text-primary',
      render: (a) => a.code,
    },
    {
      key: 'name',
      header: 'Tên tài sản',
      render: (a) => (
        <div className="min-w-0">
          <span className="block truncate font-semibold text-slate-900" title={a.name}>
            {a.name}
          </span>
          <span className="block truncate text-xs text-slate-500">{groupLabel(a)}</span>
        </div>
      ),
    },
    {
      key: 'cost',
      header: 'Nguyên giá',
      colClassName: 'w-[13%]',
      className: NUM,
      render: (a) => formatAssetAmount(a.originalCost),
    },
    {
      key: 'accumulated',
      header: 'Hao mòn lũy kế',
      wide: true,
      colClassName: 'w-[13%]',
      className: NUM,
      render: (a) => formatAssetAmount(a.accumulatedDepreciation),
    },
    {
      key: 'book',
      header: 'Giá trị còn lại',
      colClassName: 'w-[13%]',
      className: `${NUM} font-semibold text-slate-900`,
      render: (a) => formatAssetAmount(a.bookValue),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      colClassName: 'w-[13%]',
      className: 'px-2',
      render: (a) => <FixedAssetStatusTags status={a.status} state={a.depreciationState} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[11%]',
      className: 'px-2 text-right',
      render: (a) => (
        <div className="ml-auto flex flex-wrap justify-end" onClick={(e) => e.stopPropagation()}>
          {getRowActions(a, actions).map((act) => (
            <IconAction key={act.key} label={act.label} danger={act.danger} onClick={act.onClick}>
              {act.icon}
            </IconAction>
          ))}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Danh sách tài sản cố định"
      rows={assets}
      rowKey={(a) => a.id}
      columns={columns}
      tableClassName="min-w-[64rem] xl:min-w-[72rem]"
      onOpen={actions.onOpen}
      card={(a) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono text-sm font-bold text-primary">{a.code}</span>
            <FixedAssetStatusTags status={a.status} state={a.depreciationState} />
          </div>
          <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{a.name}</div>
          <div className="text-xs text-slate-500">{groupLabel(a)}</div>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt className="text-slate-500">Nguyên giá</dt>
              <dd className="font-mono tabular-nums text-slate-800">{formatAssetAmount(a.originalCost)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Giá trị còn lại</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900">{formatAssetAmount(a.bookValue)}</dd>
            </div>
          </dl>
        </div>
      )}
      cardActions={(a) => {
        const rowActions = getRowActions(a, actions);
        if (rowActions.length === 0) return null;
        return rowActions.map((act) => (
          <Button
            key={act.key}
            variant={act.danger ? 'danger' : 'outline'}
            icon={act.icon}
            onClick={act.onClick}
          >
            {act.label}
          </Button>
        ));
      }}
      footer={{
        cells: { name: `Tổng cộng ${total} tài sản cố định` },
        card: `Tổng cộng ${total} tài sản cố định`,
      }}
    />
  );
}
