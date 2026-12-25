'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, Scale } from 'lucide-react';
import { Alert } from '@/components';
import { Button, ConfirmDelete, FilterDrawer, SearchField, TabState } from '@/components-remake';
import {
  bulkDeleteVouchers,
  deleteVoucher,
  getProjectPnlReport,
  getVoucher,
  getVouchers,
  postVoucher,
  unpostVoucher,
} from '@/actions';
import { FinanceIoActions } from '@/components/finance/excel-io';
import { DateRangeFields, LedgerSummary } from '@/components/finance/shared';
import { UnpostVoucherDrawer } from '@/components/finance/voucher';
import { useCan } from '@/hooks';
import { isVoucherSelectable, useFinanceBulkDelete } from '@/hooks/finance/use-finance-bulk-delete';
import { useVoucherBulkPrint } from '@/hooks/finance/use-voucher-bulk-print';
import { useVoucherPrintOptions } from '@/hooks/finance/use-voucher-print-options';
import type {
  VoucherStatus,
  VoucherSummary,
  VoucherType,
} from '@/types';
import { formatCurrency, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { printAccountingVoucher } from '@/utils/finance';
import { GL_VOUCHER_FILTER_GROUPS } from './closing.constants';
import { JournalVouchersTable } from './journal-vouchers-table';
import { PayrollImportDrawer } from './payroll-import-drawer';

interface JournalVouchersSectionProps {
  refreshSignal?: number;
  onOpenOpeningBalance: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoucherChanged?: () => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function JournalVouchersSection({
  refreshSignal = 0,
  onOpenOpeningBalance,
  onOpenVoucherDetail,
  onVoucherChanged,
}: JournalVouchersSectionProps) {
  const { can } = useCan();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({ voucherType: 'general_journal' });
  const [dateRange, setDateRange] = useState(EMPTY_RANGE);
  const voucherTypeFilter = filters.voucherType || undefined;
  const statusFilter = filters.status || undefined;
  const deductibleFilter = filters.deductible || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;
  const [busyId, setBusyId] = useState<number | null>(null);
  const [payrollOpen, setPayrollOpen] = useState(false);
  const [deletingVoucher, setDeletingVoucher] = useState<VoucherSummary | null>(null);
  const [unpostingVoucher, setUnpostingVoucher] = useState<VoucherSummary | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'finance-gl-vouchers',
      search,
      voucherTypeFilter,
      statusFilter,
      deductibleFilter,
      fromDate,
      toDate,
      refreshSignal,
    ],
    queryFn: async () => {
      const [vRes, pnlRes] = await Promise.all([
        getVouchers({
          search: search || undefined,
          voucherType: voucherTypeFilter as VoucherType | undefined,
          status: statusFilter as VoucherStatus | undefined,
          isTaxDeductible:
            deductibleFilter === undefined ? undefined : deductibleFilter === 'true',
          fromDate,
          toDate,
          limit: 100,
        }),
        getProjectPnlReport({ reportViewMode: 'all' }).catch(() => null),
      ]);
      return { vouchers: vRes.items || [], projectPnl: pnlRes };
    },
  });

  const vouchers = data?.vouchers || [];
  const projectPnl = data?.projectPnl || null;

  const bulk = useFinanceBulkDelete({
    rows: vouchers,
    canDelete: can('finance_voucher:delete'),
    isSelectable: isVoucherSelectable,
    remove: bulkDeleteVouchers,
    onDeleted: () => {
      void refetch();
      onVoucherChanged?.();
    },
    noun: 'phiếu',
  });
  const bulkPrint = useVoucherBulkPrint(vouchers);
  const loadPrintOptions = useVoucherPrintOptions();

  const handlePost = async (id: number) => {
    setBusyId(id);
    try {
      await postVoucher(id);
      showSuccessToast('Đã ghi sổ cái chứng từ thành công');
      await refetch();
      onVoucherChanged?.();
    } catch (err) {
      showErrorToast(err, 'Không thể ghi sổ cái');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestUnpost = (id: number) => {
    const found = vouchers.find((v) => v.id === id) || null;
    setUnpostingVoucher(found);
  };

  const handleConfirmUnpost = async (reason: string) => {
    if (!unpostingVoucher) return;
    setBusyId(unpostingVoucher.id);
    try {
      await unpostVoucher(unpostingVoucher.id, { reason });
      showSuccessToast(`Đã bỏ ghi sổ chứng từ ${unpostingVoucher.voucherNo}`);
      setUnpostingVoucher(null);
      await refetch();
      onVoucherChanged?.();
    } catch (err) {
      showErrorToast(err, 'Không thể bỏ ghi sổ chứng từ');
    } finally {
      setBusyId(null);
    }
  };

  const handlePrint = async (id: number) => {
    try {
      const detail = await getVoucher(id);
      const options = await loadPrintOptions();
      if (options) await printAccountingVoucher(detail, options);
    } catch (err) {
      showErrorToast(err, 'Không thể tải dữ liệu in chứng từ');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingVoucher) return;
    setBusyId(deletingVoucher.id);
    try {
      await deleteVoucher(deletingVoucher.id);
      showSuccessToast(`Đã xóa chứng từ nháp ${deletingVoucher.voucherNo}`);
      setDeletingVoucher(null);
      await refetch();
      onVoucherChanged?.();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa chứng từ');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      {projectPnl && (
        <LedgerSummary
          className="grid-cols-1 sm:grid-cols-3"
          items={[
            { label: 'Tổng Doanh thu Công trình', value: formatCurrency(projectPnl.totalRevenue), valueClassName: 'text-primary' },
            { label: 'Tổng Giá thành / Chi phí Tập hợp', value: formatCurrency(projectPnl.totalCost) },
            { label: 'Lợi nhuận Gộp Công trình (Sổ Tài chính)', value: formatCurrency(projectPnl.totalGrossProfit), valueClassName: 'text-emerald-700' },
          ]}
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Tìm chứng từ tổng hợp"
          placeholder="Tìm số chứng từ PKT, diễn giải, công trình..."
          value={search}
          onChange={setSearch}
        />
        <FilterDrawer
          groups={GL_VOUCHER_FILTER_GROUPS}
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
        <FinanceIoActions
          target={{ kind: 'voucher', group: 'journal' }}
          bulk={bulk}
          print={bulkPrint}
          onImported={() => {
            void refetch();
            onVoucherChanged?.();
          }}
        />
        {can('finance_voucher:create') && (
          <Button variant="outline" iconOnly="mobile" icon={<FileSpreadsheet size={16} />} onClick={() => setPayrollOpen(true)}>
            Nhập bảng lương
          </Button>
        )}
        {(can('finance_setting:manage') || can('finance_voucher:post')) && (
          <Button variant="outline" iconOnly="mobile" icon={<Scale size={16} />} onClick={onOpenOpeningBalance}>
            Số dư đầu kỳ
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải chứng từ tổng hợp">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && vouchers.length === 0}
        onRetry={() => refetch()}
        empty={vouchers.length === 0}
        emptyText="Không có chứng từ nghiệp vụ khác / tổng hợp nào phù hợp điều kiện lọc."
      >
        <JournalVouchersTable
          vouchers={vouchers}
          selection={bulkPrint.rowSelection ?? bulk.rowSelection}
          busyId={busyId}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onPrint={handlePrint}
          onPost={handlePost}
          onUnpost={handleRequestUnpost}
          onDelete={setDeletingVoucher}
        />
      </TabState>

      <ConfirmDelete
        isOpen={Boolean(deletingVoucher)}
        onClose={() => setDeletingVoucher(null)}
        title="Xóa chứng từ tổng hợp nháp"
        pending={Boolean(busyId)}
        onConfirm={handleConfirmDelete}
      >
        Bạn có chắc muốn xóa chứng từ <strong>{deletingVoucher?.voucherNo || ''}</strong>?
      </ConfirmDelete>

      <PayrollImportDrawer
        isOpen={payrollOpen}
        onClose={() => setPayrollOpen(false)}
        onCreated={(voucherId) => {
          void refetch();
          onVoucherChanged?.();
          onOpenVoucherDetail(voucherId);
        }}
      />

      <UnpostVoucherDrawer
        isOpen={Boolean(unpostingVoucher)}
        onClose={() => setUnpostingVoucher(null)}
        voucher={unpostingVoucher}
        loading={Boolean(busyId)}
        onConfirm={handleConfirmUnpost}
      />
    </div>
  );
}
