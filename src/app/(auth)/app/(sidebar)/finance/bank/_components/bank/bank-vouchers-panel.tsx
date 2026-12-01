'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Button, ConfirmDelete, FilterDrawer, SearchField, TabState } from '@/components-remake';
import {
  getFinanceSetting,
  getVoucher,
  getVouchers,
  postVoucher,
  unpostVoucher,
} from '@/actions/finance';
import { DateRangeFields } from '@/components/finance/shared';
import { useFinanceShell } from '@/components/finance/shell';
import { UnpostVoucherDrawer } from '@/components/finance/voucher';
import { useCan, useDebounce } from '@/hooks';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type {
  BankAccount,
  VoucherStatus,
  VoucherSummary,
  VoucherType,
} from '@/types';
import { printAccountingVoucher } from '@/utils/finance';
import { BANK_TYPE_FILTER_GROUP, BANK_VOUCHER_TRAILING_FILTER_GROUPS } from './bank.constants';
import { BankVouchersTable } from './bank-vouchers-table';

export interface BankVouchersPanelProps {
  banks: BankAccount[];
  selectedBankId: number | null;
  onSelectBankId: (bankId: number | null) => void;
  onCreateVoucher: (voucherType: VoucherType, bankAccountId?: number) => void;
  onEditVoucher: (voucher: VoucherSummary) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoidVoucher: (voucher: VoucherSummary) => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function BankVouchersPanel({
  banks,
  selectedBankId,
  onSelectBankId,
  onCreateVoucher,
  onEditVoucher,
  onOpenVoucherDetail,
  onVoidVoucher,
}: BankVouchersPanelProps) {
  const canCreate = useCan().can('finance_voucher:create');
  const { refreshAll } = useFinanceShell();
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

  const { data: setting } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: getFinanceSetting,
    staleTime: 60_000,
  });

  const { data: vouchers = [], isLoading, isError, refetch } = useQuery({
    queryKey: [
      'finance',
      'vouchers',
      'bank-tab',
      search,
      typeFilter,
      statusFilter,
      invoiceFilter,
      deductibleFilter,
      selectedBankId,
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
        bankAccountId: selectedBankId || undefined,
        fromDate,
        toDate,
        limit: 100,
      };
      if (typeFilter === 'bank_receipt' || typeFilter === 'bank_payment') {
        const res = await getVouchers({ ...common, voucherType: typeFilter });
        return res.items;
      }
      const [rec, pay] = await Promise.all([
        getVouchers({ ...common, voucherType: 'bank_receipt' }),
        getVouchers({ ...common, voucherType: 'bank_payment' }),
      ]);
      return [...rec.items, ...pay.items].sort(
        (a, b) => b.voucherDate.localeCompare(a.voucherDate) || b.id - a.id,
      );
    },
  });

  const totals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const v of vouchers) {
      if (v.status === 'voided') continue;
      if (v.voucherType === 'bank_receipt') totalIn += v.totalAmount;
      if (v.voucherType === 'bank_payment') totalOut += v.totalAmount;
    }
    return { totalIn, totalOut };
  }, [vouchers]);

  const filterGroups = [
    BANK_TYPE_FILTER_GROUP,
    {
      key: 'bank',
      label: 'TK Ngân hàng',
      options: banks.map((b) => ({
        value: String(b.id),
        label: `${b.bankCode} - ${b.accountNumber}`,
      })),
    },
    ...BANK_VOUCHER_TRAILING_FILTER_GROUPS,
  ];

  // Tài khoản đang chọn dùng chung với thẻ tài khoản và Sổ TGNH nên giữ ở view
  const handleFiltersChange = ({ bank, ...rest }: Record<string, string>) => {
    setFilters(rest);
    onSelectBankId(bank ? Number(bank) : null);
  };

  const handlePrint = async (row: VoucherSummary) => {
    setBusyId(row.id);
    try {
      const detail = await getVoucher(row.id);
      await printAccountingVoucher(detail, { accountingRegime: setting?.accountingRegime });
    } catch (err) {
      showErrorToast(err, 'Không thể tải chứng từ để in');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPost = async () => {
    if (!postTarget) return;
    setBusyId(postTarget.id);
    try {
      await postVoucher(postTarget.id);
      showSuccessToast(`Đã ghi sổ chứng từ ${postTarget.voucherNo}`);
      await refreshAll();
      setPostTarget(null);
    } catch (err) {
      showErrorToast(err, 'Không thể ghi sổ chứng từ');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmUnpost = async (reason: string) => {
    if (!unpostTarget) return;
    setBusyId(unpostTarget.id);
    try {
      await unpostVoucher(unpostTarget.id, { reason });
      showSuccessToast(`Đã bỏ ghi sổ chứng từ ${unpostTarget.voucherNo}`);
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
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <SearchField
            label="Tìm chứng từ ngân hàng"
            placeholder="Tìm số chứng từ, đối tác, nội dung chuyển khoản..."
            value={searchText}
            onChange={setSearchText}
          />
          <FilterDrawer
            groups={filterGroups}
            value={{ ...filters, bank: selectedBankId ? String(selectedBankId) : '' }}
            onChange={handleFiltersChange}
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
        </div>
        {canCreate && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              icon={<ArrowDownLeft size={16} />}
              onClick={() => onCreateVoucher('bank_receipt', selectedBankId || undefined)}
              className="flex-1 md:flex-none"
            >
              Lập Báo Có
            </Button>
            <Button
              icon={<ArrowUpRight size={16} />}
              onClick={() => onCreateVoucher('bank_payment', selectedBankId || undefined)}
              className="flex-1 md:flex-none"
            >
              Lập Ủy nhiệm chi
            </Button>
          </div>
        )}
      </div>

      <TabState
        loading={isLoading}
        error={isError && vouchers.length === 0}
        onRetry={() => refetch()}
        empty={vouchers.length === 0}
        emptyText="Chưa có chứng từ Báo Có / Ủy nhiệm chi nào."
      >
        <BankVouchersTable
          vouchers={vouchers}
          busyId={busyId}
          totalIn={totals.totalIn}
          totalOut={totals.totalOut}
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
        title="Ghi sổ cái chứng từ Ngân hàng"
        tone="primary"
        warning=""
        confirmLabel="Ghi sổ cái"
        pending={busyId !== null}
        onConfirm={handleConfirmPost}
      >
        {postTarget && (
          <>
            Xác nhận ghi sổ cái cho chứng từ <strong>{postTarget.voucherNo}</strong> (
            {formatCurrency(postTarget.totalAmount)})?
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
