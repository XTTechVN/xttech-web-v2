'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConfirmDelete, FilterDrawer, SearchField, TabState } from '@/components-remake';
import {
  bulkDeleteVouchers,
  getVoucher,
  getVouchers,
  postVoucher,
  unpostVoucher,
} from '@/actions/finance';
import { FinanceIoActions } from '@/components/finance/excel-io';
import { DateRangeFields } from '@/components/finance/shared';
import { useFinanceShell } from '@/components/finance/shell';
import { UnpostVoucherDrawer } from '@/components/finance/voucher';
import { useCan, useDebounce } from '@/hooks';
import { isVoucherSelectable, useFinanceBulkDelete } from '@/hooks/finance/use-finance-bulk-delete';
import { useVoucherBulkPrint } from '@/hooks/finance/use-voucher-bulk-print';
import { useVoucherPrintOptions } from '@/hooks/finance/use-voucher-print-options';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { VoucherStatus, VoucherSummary } from '@/types';
import { printAccountingVoucher } from '@/utils/finance';
import { CASH_VOUCHER_FILTER_GROUPS } from './cash.constants';
import { CashVouchersTable } from './cash-vouchers-table';

export interface CashVouchersPanelProps {
  onEditVoucher: (voucher: VoucherSummary) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoidVoucher: (voucher: VoucherSummary) => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function CashVouchersPanel({
  onEditVoucher,
  onOpenVoucherDetail,
  onVoidVoucher,
}: CashVouchersPanelProps) {
  const { refreshAll } = useFinanceShell();
  const { can } = useCan();
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 500);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [dateRange, setDateRange] = useState(EMPTY_RANGE);
  const typeFilter = filters.type || undefined;
  const statusFilter = filters.status || undefined;
  const invoiceFilter = filters.invoice || undefined;
  const deductibleFilter = filters.deductible || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;
  const [postTarget, setPostTarget] = useState<VoucherSummary | null>(null);
  const [unpostTarget, setUnpostTarget] = useState<VoucherSummary | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data: vouchers = [], isLoading, isError, refetch } = useQuery({
    queryKey: [
      'finance',
      'vouchers',
      'cash-tab',
      search,
      typeFilter,
      statusFilter,
      invoiceFilter,
      deductibleFilter,
      fromDate,
      toDate,
    ],
    queryFn: async () => {
      const common = {
        search: search || undefined,
        status: statusFilter as VoucherStatus | undefined,
        hasValidInvoice:
          invoiceFilter === 'true' ? true : invoiceFilter === 'false' ? false : undefined,
        isTaxDeductible:
          deductibleFilter === 'true' ? true : deductibleFilter === 'false' ? false : undefined,
        fromDate,
        toDate,
        limit: 100,
      };
      if (typeFilter === 'cash_receipt' || typeFilter === 'cash_payment') {
        const res = await getVouchers({ ...common, voucherType: typeFilter });
        return res.items;
      }
      const [receiptsRes, paymentsRes] = await Promise.all([
        getVouchers({ ...common, voucherType: 'cash_receipt' }),
        getVouchers({ ...common, voucherType: 'cash_payment' }),
      ]);
      return [...receiptsRes.items, ...paymentsRes.items].sort(
        (a, b) => b.voucherDate.localeCompare(a.voucherDate) || b.id - a.id,
      );
    },
  });

  const bulk = useFinanceBulkDelete({
    rows: vouchers,
    canDelete: can('finance_voucher:delete'),
    isSelectable: isVoucherSelectable,
    remove: bulkDeleteVouchers,
    onDeleted: () => void refreshAll(),
    noun: 'phiếu',
  });
  const bulkPrint = useVoucherBulkPrint(vouchers);
  const loadPrintOptions = useVoucherPrintOptions();

  const totals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const v of vouchers) {
      if (v.status === 'voided') continue;
      if (v.voucherType === 'cash_receipt') totalIn += v.totalAmount;
      if (v.voucherType === 'cash_payment') totalOut += v.totalAmount;
    }
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [vouchers]);

  const handlePrint = async (row: VoucherSummary) => {
    setBusyId(row.id);
    try {
      const detail = await getVoucher(row.id);
      const options = await loadPrintOptions();
      if (options) await printAccountingVoucher(detail, options);
    } catch (err) {
      showErrorToast(err, 'Không thể tải phiếu để in');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPost = async () => {
    if (!postTarget) return;
    setBusyId(postTarget.id);
    try {
      await postVoucher(postTarget.id);
      showSuccessToast(`Đã ghi sổ cái ${postTarget.voucherNo}`);
      await refreshAll();
      setPostTarget(null);
    } catch (err) {
      showErrorToast(err, 'Không thể ghi sổ cái chứng từ');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmUnpost = async (reason: string) => {
    if (!unpostTarget) return;
    setBusyId(unpostTarget.id);
    try {
      await unpostVoucher(unpostTarget.id, { reason });
      showSuccessToast(`Đã bỏ ghi sổ ${unpostTarget.voucherNo}`);
      await refreshAll();
      setUnpostTarget(null);
    } catch (err) {
      showErrorToast(err, 'Không thể bỏ ghi sổ chứng từ');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Tìm phiếu thu, phiếu chi"
          placeholder="Tìm số phiếu, người nộp/nhận, diễn giải..."
          value={searchText}
          onChange={setSearchText}
        />
        <FilterDrawer
          groups={CASH_VOUCHER_FILTER_GROUPS}
          value={filters}
          onChange={setFilters}
          extra={{
            node: (
              <DateRangeFields
                fromDate={dateRange.fromDate}
                toDate={dateRange.toDate}
                onChange={setDateRange}
                fromLabel="Ngày CT từ"
                toLabel="Ngày CT đến"
                showPresets
              />
            ),
            count: fromDate || toDate ? 1 : 0,
            onReset: () => setDateRange(EMPTY_RANGE),
          }}
        />
        <FinanceIoActions target={{ kind: 'voucher', group: 'cash' }} bulk={bulk} print={bulkPrint} onImported={() => void refreshAll()} />
      </div>

      <TabState
        loading={isLoading}
        error={isError && vouchers.length === 0}
        onRetry={() => refetch()}
        empty={vouchers.length === 0}
        emptyText="Chưa có phiếu thu / chi tiền mặt nào."
      >
        <CashVouchersTable
          vouchers={vouchers}
          selection={bulkPrint.rowSelection ?? bulk.rowSelection}
          busyId={busyId}
          totalIn={totals.totalIn}
          totalOut={totals.totalOut}
          net={totals.net}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onPrint={handlePrint}
          onEditVoucher={onEditVoucher}
          onPostVoucher={setPostTarget}
          onUnpostVoucher={setUnpostTarget}
          onVoidVoucher={onVoidVoucher}
        />
      </TabState>

      <ConfirmDelete
        isOpen={Boolean(postTarget)}
        onClose={() => setPostTarget(null)}
        title="Xác nhận Ghi sổ cái chứng từ"
        tone="primary"
        warning=""
        confirmLabel="Ghi sổ cái"
        pending={busyId !== null}
        onConfirm={handleConfirmPost}
      >
        {postTarget && (
          <>
            Ghi sổ cái chứng từ <strong>{postTarget.voucherNo}</strong> (
            {formatCurrency(postTarget.totalAmount)})? Sau khi ghi sổ, số liệu sẽ cập nhật vào Sổ Quỹ
            S07-DN &amp; Báo cáo.
          </>
        )}
      </ConfirmDelete>

      <UnpostVoucherDrawer
        isOpen={Boolean(unpostTarget)}
        onClose={() => setUnpostTarget(null)}
        voucher={unpostTarget}
        loading={busyId !== null}
        onConfirm={handleConfirmUnpost}
      />
    </div>
  );
}
