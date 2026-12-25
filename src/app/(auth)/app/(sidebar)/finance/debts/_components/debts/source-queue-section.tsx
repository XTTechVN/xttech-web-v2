'use client';

import React, { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Alert, Switch } from '@/components';
import { TablePagination } from '@/components/table';
import { TabState, Tag } from '@/components-remake';
import {
  getFinanceSetting,
  getSourceQueue,
  importSourceQueueItem,
  setAcceptanceRevenueSkip,
} from '@/actions';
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
import { AcceptanceMissingInvoice } from './acceptance-missing-invoice';
import { AcceptanceSkipDrawer } from './acceptance-skip-drawer';
import { SourceQueueImportDrawer } from './source-queue-import-drawer';
import { SourceQueueTable } from './source-queue-table';
import { SourceQueueToolbar } from './source-queue-toolbar';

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const sourceTypeFilter = filters.sourceType || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;
  const [importingKey, setImportingKey] = useState<string | null>(null);
  const [configuringItem, setConfiguringItem] = useState<SourceQueueItem | null>(null);
  const [skippedOnly, setSkippedOnly] = useState(false);
  const [skippingItem, setSkippingItem] = useState<SourceQueueItem | null>(null);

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
      skippedOnly,
      refreshSignal,
      page,
      pageSize,
    ],
    queryFn: () =>
      getSourceQueue({
        search: search || undefined,
        sourceType: sourceTypeFilter as SourceQueueType | undefined,
        includeImported: statusFilter === 'all',
        skippedOnly: skippedOnly || undefined,
        fromDate,
        toDate,
        offset: (page - 1) * pageSize,
        limit: pageSize,
      }),
    placeholderData: keepPreviousData,
  });

  const items = useMemo(() => data?.items || [], [data?.items]);
  const total = data?.meta?.total ?? items.length;
  const totalPages = Math.ceil(total / pageSize);
  // Nhập xong dòng cuối của trang cuối thì lùi về trang còn dữ liệu
  if (data && data.meta.offset >= total && page > Math.max(totalPages, 1)) {
    setPage(Math.max(totalPages, 1));
  }

  const handleQuickImport = async (item: SourceQueueItem) => {
    // Biên bản nghiệm thu phải soát số tiền; chưa suy ra được TK Có thì bắt buộc chọn trong drawer
    if (item.sourceType === 'project_acceptance' || item.suggestedCreditAccountId == null) {
      setConfiguringItem(item);
      return;
    }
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
        creditAccountId: item.suggestedCreditAccountId,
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
      // Máy chủ từ chối thường do dữ liệu nguồn đã đổi
      void refetch();
    } finally {
      setImportingKey(null);
    }
  };

  const afterSkipChange = async () => {
    await refetch();
    onVoucherImported?.();
  };

  const handleUnskip = async (item: SourceQueueItem) => {
    setImportingKey(`${item.sourceType}-${item.sourceId}`);
    try {
      await setAcceptanceRevenueSkip(item.sourceId, null);
      showSuccessToast(`Đã bỏ đánh dấu ${item.sourceCode}`);
      await afterSkipChange();
    } catch (err) {
      showErrorToast(err, 'Không thể bỏ đánh dấu biên bản');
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
      <SourceQueueToolbar
        search={search}
        filters={filters}
        statusFilter={statusFilter}
        dateRange={dateRange}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onFiltersChange={(value) => {
          setFilters(value);
          setPage(1);
        }}
        onStatusChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onDateRangeChange={(value) => {
          setDateRange(value);
          setPage(1);
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Switch
          label="Đã bỏ qua"
          checked={skippedOnly}
          onChange={(e) => {
            setSkippedOnly(e.target.checked);
            setPage(1);
          }}
        />
        <AcceptanceMissingInvoice refreshSignal={refreshSignal} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="teal">{`Trang này, chờ duyệt: ${formatCurrency(pendingTotalAmount)}`}</Tag>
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
        emptyText={
          skippedOnly
            ? 'Chưa có biên bản nghiệm thu nào được đánh dấu đã ghi tay.'
            : 'Không có giao dịch nguồn nào đang chờ hạch toán. Các giao dịch thanh toán HĐ, phiếu nhập/xuất kho đã duyệt, đơn đặt kính và biên bản nghiệm thu đã ký sẽ tự động xuất hiện tại đây.'
        }
      >
        <SourceQueueTable
          items={items}
          accounts={accounts}
          importingKey={importingKey}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onConfigureItem={setConfiguringItem}
          onQuickImport={handleQuickImport}
          onSkipItem={setSkippingItem}
          onUnskipItem={handleUnskip}
        />
      </TabState>

      <TablePagination
        currentPage={page}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <AcceptanceSkipDrawer
        item={skippingItem}
        onClose={() => setSkippingItem(null)}
        onSkipped={afterSkipChange}
      />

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
