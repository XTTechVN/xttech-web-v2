'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components';
import { FilterDrawer, SearchField, Select, TabState, Tag } from '@/components-remake';
import {
  getFinanceSetting,
  getSourceQueue,
  importSourceQueueItem,
} from '@/actions';
import { DateRangeFields } from '@/components/finance/shared';
import { useCan } from '@/hooks';
import type {
  Account,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
  SourceQueueImportPayload,
  SourceQueueItem,
  SourceQueueType,
} from '@/types';
import { formatCurrency, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { AR_AP_QUEUE_STATUS_OPTIONS, SOURCE_QUEUE_FILTER_GROUPS } from './debts.constants';
import { SourceQueueImportDrawer } from './source-queue-import-drawer';
import { SourceQueueTable } from './source-queue-table';

interface SourceQueueSectionProps {
  accounts: Account[];
  bankAccounts: BankAccount[];
  costItems: CostItem[];
  templates: AutoPostingTemplate[];
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoucherImported?: () => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function SourceQueueSection({
  accounts,
  bankAccounts,
  costItems,
  templates,
  refreshSignal = 0,
  onOpenVoucherDetail,
  onVoucherImported,
}: SourceQueueSectionProps) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [dateRange, setDateRange] = useState(EMPTY_RANGE);
  const sourceTypeFilter = filters.sourceType || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;
  const [importingKey, setImportingKey] = useState<string | null>(null);
  const [configuringItem, setConfiguringItem] = useState<SourceQueueItem | null>(null);

  const { data: setting } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: getFinanceSetting,
    staleTime: 60_000,
  });

  const { can } = useCan();
  const canAutoPost =
    !(setting?.enforceMakerChecker ?? true) && can('finance_voucher:post');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'finance-source-queue',
      search,
      sourceTypeFilter,
      statusFilter,
      fromDate,
      toDate,
      refreshSignal,
    ],
    queryFn: () =>
      getSourceQueue({
        search: search || undefined,
        sourceType: sourceTypeFilter as SourceQueueType | undefined,
        includeImported: statusFilter === 'all',
        fromDate,
        toDate,
        limit: 100,
      }),
  });

  const items = useMemo(() => data?.items || [], [data?.items]);
  const total = data?.meta?.total ?? items.length;

  const handleQuickImport = async (item: SourceQueueItem) => {
    const key = `${item.sourceType}-${item.sourceId}`;
    setImportingKey(key);
    try {
      const voucher = await importSourceQueueItem({
        sourceType: item.sourceType,
        sourceId: item.sourceId,
        voucherType: item.suggestedVoucherType,
        hasValidInvoice: item.suggestedHasValidInvoice,
        ...(item.suggestedTemplateId != null ? { autoPostingTemplateId: item.suggestedTemplateId } : {}),
        ...(item.suggestedBankAccountId != null ? { bankAccountId: item.suggestedBankAccountId } : {}),
        ...(item.suggestedDebitAccountId != null ? { debitAccountId: item.suggestedDebitAccountId } : {}),
        ...(item.suggestedCreditAccountId != null ? { creditAccountId: item.suggestedCreditAccountId } : {}),
        ...(item.suggestedCostItemId != null ? { costItemId: item.suggestedCostItemId } : {}),
      });
      showSuccessToast(`Đã tạo chứng từ nháp ${voucher.voucherNo} từ ${item.sourceCode}`);
      await refetch();
      onVoucherImported?.();
    } catch (err) {
      showErrorToast(err, 'Lỗi khi import chứng từ từ nguồn nghiệp vụ');
    } finally {
      setImportingKey(null);
    }
  };

  const handleDrawerImport = async (payload: SourceQueueImportPayload) => {
    const key = `${payload.sourceType}-${payload.sourceId}`;
    setImportingKey(key);
    try {
      const voucher = await importSourceQueueItem(payload);
      showSuccessToast(`Đã tạo chứng từ ${voucher.voucherNo} thành công`);
      setConfiguringItem(null);
      await refetch();
      onVoucherImported?.();
    } catch (err) {
      showErrorToast(err, 'Lỗi khi import chứng từ');
    } finally {
      setImportingKey(null);
    }
  };

  const pendingTotalAmount = useMemo(
    () => items.filter((i) => !i.alreadyImported).reduce((sum, i) => sum + i.amount, 0),
    [items],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchField
          label="Tìm trong hàng chờ hạch toán"
          placeholder="Tìm mã phiếu nguồn, công trình, đối tác..."
          value={search}
          onChange={setSearch}
        />
        <FilterDrawer
          groups={SOURCE_QUEUE_FILTER_GROUPS}
          value={filters}
          onChange={setFilters}
          extra={{
            node: (
              <>
                <Select
                  side
                  label="Trạng thái"
                  value={statusFilter}
                  options={AR_AP_QUEUE_STATUS_OPTIONS}
                  onChange={setStatusFilter}
                />
                <DateRangeFields
                  fromDate={dateRange.fromDate}
                  toDate={dateRange.toDate}
                  onChange={setDateRange}
                  showPresets
                />
              </>
            ),
            count: (statusFilter !== 'pending' ? 1 : 0) + (fromDate || toDate ? 1 : 0),
            onReset: () => {
              setStatusFilter('pending');
              setDateRange(EMPTY_RANGE);
            },
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="teal">{`Chờ duyệt: ${formatCurrency(pendingTotalAmount)}`}</Tag>
        <Tag>{`Số giao dịch: ${total}`}</Tag>
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải hàng chờ hạch toán">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && items.length === 0}
        onRetry={() => refetch()}
        empty={items.length === 0}
        emptyText="Không có giao dịch nguồn nào đang chờ hạch toán. Các giao dịch thanh toán HĐ, phiếu nhập/xuất kho đã duyệt và đơn đặt kính sẽ tự động xuất hiện tại đây."
      >
        <SourceQueueTable
          items={items}
          accounts={accounts}
          importingKey={importingKey}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onConfigureItem={setConfiguringItem}
          onQuickImport={handleQuickImport}
        />
      </TabState>

      <SourceQueueImportDrawer
        item={configuringItem}
        accounts={accounts}
        bankAccounts={bankAccounts}
        costItems={costItems}
        templates={templates}
        canAutoPost={canAutoPost}
        enforceMakerChecker={setting?.enforceMakerChecker ?? true}
        submitting={Boolean(importingKey)}
        onClose={() => setConfiguringItem(null)}
        onConfirmImport={handleDrawerImport}
      />
    </div>
  );
}
