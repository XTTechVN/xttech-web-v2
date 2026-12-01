'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Alert } from '@/components';
import { Button, FilterDrawer, SearchField, TabState } from '@/components-remake';
import {
  confirmCashCount,
  createCashCountAdjustment,
  getCashCounts,
  voidCashCount,
} from '@/actions';
import { DateRangeFields } from '@/components/finance/shared';
import { useFinanceShell } from '@/components/finance/shell';
import { useCan, useDebounce } from '@/hooks';
import type { CashCountMinute, CashCountStatus } from '@/types';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { CASH_COUNT_FILTER_GROUPS } from './cash.constants';
import { CashCountFormDrawer } from './cash-count-form-drawer';
import { CashCountTable } from './cash-count-table';
import { VoidCashCountDrawer } from './void-cash-count-drawer';

export interface CashCountPanelProps {
  currentBookBalance?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function CashCountPanel({
  currentBookBalance = 0,
  onOpenVoucherDetail,
}: CashCountPanelProps) {
  const { refreshAll } = useFinanceShell();
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 500);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [dateRange, setDateRange] = useState(EMPTY_RANGE);
  const statusFilter = filters.status || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;
  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [voidTarget, setVoidTarget] = useState<CashCountMinute | null>(null);

  const { can } = useCan();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'cash-counts', search, statusFilter, fromDate, toDate],
    queryFn: () =>
      getCashCounts({
        search: search || undefined,
        status: statusFilter as CashCountStatus | undefined,
        fromDate,
        toDate,
        limit: 50,
      }),
  });

  const rows = useMemo(() => data?.items || [], [data?.items]);

  const handleConfirm = async (minute: CashCountMinute) => {
    setBusyId(minute.id);
    try {
      await confirmCashCount(minute.id);
      await refreshAll();
      showSuccessToast(`Đã xác nhận biên bản kiểm kê ${minute.minuteNo}`);
    } catch (err) {
      showErrorToast(err, 'Không thể xác nhận biên bản kiểm kê quỹ');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateAdjustment = async (minute: CashCountMinute) => {
    setBusyId(minute.id);
    try {
      const voucher = await createCashCountAdjustment(minute.id);
      await refreshAll();
      showSuccessToast(`Đã tạo phiếu nháp xử lý chênh lệch ${voucher.voucherNo}`);
    } catch (err) {
      showErrorToast(err, 'Không thể tạo phiếu điều chỉnh chênh lệch quỹ');
    } finally {
      setBusyId(null);
    }
  };

  const handleVoid = async (reason: string) => {
    if (!voidTarget) return;
    setBusyId(voidTarget.id);
    try {
      await voidCashCount(voidTarget.id, { reason });
      await refreshAll();
      showSuccessToast(`Đã hủy biên bản ${voidTarget.minuteNo}`);
      setVoidTarget(null);
    } catch (err) {
      showErrorToast(err, 'Không thể hủy biên bản kiểm kê');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchField
          label="Tìm biên bản kiểm kê quỹ"
          placeholder="Tìm số biên bản, nguyên nhân chênh lệch..."
          value={searchText}
          onChange={setSearchText}
        />
        <FilterDrawer
          groups={CASH_COUNT_FILTER_GROUPS}
          value={filters}
          onChange={setFilters}
          extra={{
            node: (
              <DateRangeFields
                fromDate={dateRange.fromDate}
                toDate={dateRange.toDate}
                onChange={setDateRange}
                fromLabel="Ngày kiểm kê từ"
                toLabel="Ngày kiểm kê đến"
                showPresets
              />
            ),
            count: fromDate || toDate ? 1 : 0,
            onReset: () => setDateRange(EMPTY_RANGE),
          }}
        />
        {can('finance_voucher:create') && (
          <Button
            iconOnly="mobile"
            icon={<Plus size={16} />}
            onClick={() => setCreateOpen(true)}
            className="md:ml-auto"
          >
            Lập biên bản kiểm kê
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải danh sách kiểm kê quỹ">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && rows.length === 0}
        onRetry={() => refetch()}
        empty={rows.length === 0}
        emptyText="Chưa có biên bản kiểm kê quỹ. Lập biên bản kiểm kê theo mệnh giá tiền để đối chiếu tồn quỹ thực tế và Sổ Quỹ S07-DN."
      >
        <CashCountTable
          rows={rows}
          busyId={busyId}
          canCashierConfirm={can('finance_voucher:cashier_confirm')}
          canCreate={can('finance_voucher:create')}
          onConfirm={handleConfirm}
          onCreateAdjustment={handleCreateAdjustment}
          onVoid={setVoidTarget}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      </TabState>

      <CashCountFormDrawer
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        bookBalanceHint={currentBookBalance}
      />

      <VoidCashCountDrawer
        isOpen={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        minute={voidTarget}
        loading={busyId !== null}
        onConfirm={handleVoid}
      />
    </div>
  );
}
