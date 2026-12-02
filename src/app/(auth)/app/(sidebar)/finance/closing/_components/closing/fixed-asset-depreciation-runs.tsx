'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Undo2 } from 'lucide-react';
import { Textarea } from '@/components';
import { Button, ConfirmDelete, DataTable, TabState, Tag, type Column } from '@/components-remake';
import { voidFixedAssetDepreciationRun } from '@/actions';
import { FIXED_ASSET_RUN_STATUS_MAP } from '@/config/finance-fixed-asset';
import { useCan } from '@/hooks';
import { useDepreciationRuns } from '@/hooks/finance';
import type { FixedAssetDepreciationRun } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { formatAssetAmount, formatPeriod, getFixedAssetErrorMessage } from '@/utils/finance';

const MIN_REASON = 5;
const NUM = 'whitespace-nowrap px-2 text-right font-mono tabular-nums';

interface Props {
  onOpenVoucherDetail: (voucherId: number) => void;
  onChanged?: () => void;
}

/** Lịch sử các kỳ khấu hao đã chạy; hủy kỳ cần quyền bỏ ghi sổ và lý do */
export function FixedAssetDepreciationRuns({ onOpenVoucherDetail, onChanged }: Props) {
  const canUnpost = useCan().can('finance_voucher:unpost');
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useDepreciationRuns({ limit: 24 });
  const [target, setTarget] = useState<FixedAssetDepreciationRun | null>(null);
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const runs = data?.items ?? [];

  const close = () => {
    setTarget(null);
    setReason('');
  };

  const handleVoid = async () => {
    if (!target) return;
    if (reason.trim().length < MIN_REASON) {
      showErrorToast(`Hủy kỳ khấu hao bắt buộc nhập lý do tối thiểu ${MIN_REASON} ký tự.`);
      return;
    }
    setPending(true);
    try {
      await voidFixedAssetDepreciationRun(target.id, { reason: reason.trim() });
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã hủy kỳ khấu hao ${formatPeriod(target.fiscalYear, target.periodMonth)}`);
      close();
      onChanged?.();
    } catch (err) {
      showErrorToast(getFixedAssetErrorMessage(err, 'Không thể hủy kỳ khấu hao'));
    } finally {
      setPending(false);
    }
  };

  const voucherButton = (run: FixedAssetDepreciationRun) =>
    run.voucherId ? (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenVoucherDetail(run.voucherId!);
        }}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-control border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-bold text-primary hover:bg-primary/5 lg:min-h-0"
      >
        <Eye size={12} />
        {run.voucherNo || `#${run.voucherId}`}
      </button>
    ) : (
      <span className="text-slate-400">—</span>
    );

  const statusTag = (run: FixedAssetDepreciationRun) => {
    const meta = FIXED_ASSET_RUN_STATUS_MAP[run.status];
    return <Tag tone={meta?.tone ?? 'slate'}>{meta?.label ?? run.status}</Tag>;
  };

  const columns: Column<FixedAssetDepreciationRun>[] = [
    {
      key: 'period',
      header: 'Kỳ',
      className: 'whitespace-nowrap font-mono font-bold text-slate-900',
      render: (r) => formatPeriod(r.fiscalYear, r.periodMonth),
    },
    { key: 'voucher', header: 'Chứng từ', className: 'px-2', render: voucherButton },
    { key: 'count', header: 'Số TS', className: NUM, render: (r) => r.assetCount },
    {
      key: 'total',
      header: 'Tổng khấu hao',
      className: `${NUM} font-semibold text-primary`,
      render: (r) => formatAssetAmount(r.totalAmount),
    },
    {
      key: 'nonDeductible',
      header: 'Không được trừ',
      wide: true,
      className: `${NUM} text-amber-700`,
      render: (r) => formatAssetAmount(r.totalNonDeductible),
    },
    { key: 'status', header: 'Trạng thái', className: 'px-2', render: statusTag },
    {
      key: 'actor',
      header: 'Người chạy',
      wide: true,
      className: 'px-2 text-slate-600',
      render: (r) => r.createdByName || '—',
    },
    {
      key: 'actions',
      header: 'Thao tác',
      className: 'px-2 text-right',
      render: (r) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canUnpost && r.status === 'posted' && (
            <Button variant="outline" icon={<Undo2 size={16} />} onClick={() => setTarget(r)}>
              Hủy kỳ
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <h3 className="font-heading text-sm font-semibold text-slate-900">Lịch sử các kỳ khấu hao</h3>
      <TabState
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        empty={runs.length === 0}
        emptyText="Chưa chạy kỳ khấu hao nào."
      >
        <DataTable
          caption="Lịch sử các kỳ khấu hao tài sản cố định"
          rows={runs}
          rowKey={(r) => r.id}
          columns={columns}
          card={(r) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-sm font-bold text-slate-900">{formatPeriod(r.fiscalYear, r.periodMonth)}</span>
                {statusTag(r)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>{r.assetCount} tài sản</span>
                <span className="font-mono tabular-nums font-semibold text-primary">{formatAssetAmount(r.totalAmount)}</span>
              </div>
              <div>{voucherButton(r)}</div>
            </div>
          )}
          cardActions={(r) =>
            canUnpost && r.status === 'posted' ? (
              <Button variant="outline" icon={<Undo2 size={16} />} onClick={() => setTarget(r)}>
                Hủy kỳ
              </Button>
            ) : null
          }
        />
      </TabState>

      <ConfirmDelete
        isOpen={target !== null}
        onClose={close}
        title={target ? `Hủy kỳ khấu hao ${formatPeriod(target.fiscalYear, target.periodMonth)}` : 'Hủy kỳ khấu hao'}
        confirmLabel="Hủy kỳ khấu hao"
        warning=""
        pending={pending}
        onConfirm={handleVoid}
      >
        <div className="space-y-3">
          <p>
            Chứng từ khấu hao <strong>{target?.voucherNo}</strong> sẽ bị hủy và số liệu hao mòn của kỳ này được hoàn lại. Chỉ hủy được khi các kỳ sau chưa chạy.
          </p>
          <Textarea
            label={`Lý do hủy kỳ * (tối thiểu ${MIN_REASON} ký tự)`}
            fullWidth
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </ConfirmDelete>
    </div>
  );
}
