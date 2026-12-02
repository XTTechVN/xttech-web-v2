'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { AlertTriangle, ArrowRight, FileCode2, FileSpreadsheet, Plus } from 'lucide-react';
import { Alert } from '@/components';
import { Button, ConfirmDelete, FilterDrawer, SearchField, TabState } from '@/components-remake';
import { deleteTaxInvoice, getTaxInvoices, getTaxInvoiceWarnings } from '@/actions';
import { DateRangeFields } from '@/components/finance/shared';
import { FINANCE_PAGE_META } from '@/config/finance';
import { usePageTransition } from '@/contexts';
import { useCan } from '@/hooks';
import type {
  Account,
  TaxInvoice,
  TaxInvoiceDirection,
  VatRate,
} from '@/types';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { ImportExcelDrawer } from './import-excel-drawer';
import { TaxInvoiceDrawer } from './tax-invoice-drawer';
import { TaxInvoicesTable } from './tax-invoices-table';
import { TAX_INVOICE_FILTER_GROUPS } from './tax.constants';

interface TaxInvoicesSectionProps {
  accounts: Account[];
  canViewStatutoryTax?: boolean;
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const EMPTY_RANGE = { fromDate: '', toDate: '' };

export function TaxInvoicesSection({
  accounts,
  canViewStatutoryTax = false,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: TaxInvoicesSectionProps) {
  const { navigateTo } = usePageTransition();
  const { can } = useCan();
  const canCreate = can('finance_voucher:create');
  const now = dayjs();
  const currentQuarter = Math.ceil((now.month() + 1) / 3);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [dateRange, setDateRange] = useState(EMPTY_RANGE);
  const direction = filters.direction || undefined;
  const vatRate = filters.vatRate || undefined;
  const deductibleFilter = filters.deductible || undefined;
  const statusFilter = filters.status || undefined;
  const fromDate = dateRange.fromDate || undefined;
  const toDate = dateRange.toDate || undefined;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importExcelOpen, setImportExcelOpen] = useState(false);
  const [initialXmlMode, setInitialXmlMode] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<TaxInvoice | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<TaxInvoice | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'finance-tax-invoices',
      search,
      direction,
      vatRate,
      deductibleFilter,
      statusFilter,
      fromDate,
      toDate,
      refreshSignal,
    ],
    queryFn: () =>
      getTaxInvoices({
        search: search || undefined,
        direction: direction as TaxInvoiceDirection | undefined,
        vatRate: vatRate as VatRate | undefined,
        isTaxDeductible: deductibleFilter === undefined ? undefined : deductibleFilter === 'true',
        status: statusFilter,
        fromDate,
        toDate,
        limit: 100,
      }),
  });

  const { data: invoiceWarnings } = useQuery({
    queryKey: ['finance', 'statutory', 'tax-invoice-warnings', now.year(), currentQuarter, refreshSignal],
    queryFn: () => getTaxInvoiceWarnings({ year: now.year(), quarter: currentQuarter }),
    enabled: canViewStatutoryTax,
    staleTime: 60_000,
  });

  const invoices = data?.items || [];

  const handleConfirmDelete = async () => {
    if (!deletingInvoice) return;
    setDeleting(true);
    try {
      await deleteTaxInvoice(deletingInvoice.id);
      showSuccessToast(`Đã xóa hóa đơn ${deletingInvoice.invoiceSeries}-${deletingInvoice.invoiceNumber}`);
      setDeletingInvoice(null);
      await refetch();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa hóa đơn thuế');
    } finally {
      setDeleting(false);
    }
  };

  const openCreate = (xmlMode: boolean) => {
    setEditingInvoice(null);
    setInitialXmlMode(xmlMode);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Tìm hóa đơn thuế"
          placeholder="Tìm số hóa đơn, MST, tên đối tác..."
          value={search}
          onChange={setSearch}
        />
        <FilterDrawer
          groups={TAX_INVOICE_FILTER_GROUPS}
          value={filters}
          onChange={setFilters}
          extra={{
            node: (
              <DateRangeFields
                fromDate={dateRange.fromDate}
                toDate={dateRange.toDate}
                onChange={setDateRange}
                fromLabel="Ngày HĐ từ"
                toLabel="Ngày HĐ đến"
                showPresets
              />
            ),
            count: fromDate || toDate ? 1 : 0,
            onReset: () => setDateRange(EMPTY_RANGE),
          }}
        />
        {canCreate && (
          <>
            <Button
              variant="outline"
              iconOnly="mobile"
              icon={<FileSpreadsheet size={16} />}
              onClick={() => setImportExcelOpen(true)}
            >
              Nhập Excel GDT
            </Button>
            <Button
              variant="outline"
              iconOnly="mobile"
              icon={<FileCode2 size={16} />}
              onClick={() => openCreate(true)}
            >
              Tải XML HĐĐT
            </Button>
            <Button iconOnly="mobile" icon={<Plus size={16} />} onClick={() => openCreate(false)}>
              Thêm hóa đơn
            </Button>
          </>
        )}
      </div>

      {canViewStatutoryTax && invoiceWarnings && invoiceWarnings.totalAffected > 0 && (
        <Alert
          variant="warning"
          title={`Có ${invoiceWarnings.totalAffected} hóa đơn ảnh hưởng tờ khai 01/GTGT Quý ${currentQuarter}/${now.year()}`}
          icon={<AlertTriangle size={15} />}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {invoiceWarnings.message ||
                `Thiếu chỉ tiêu tờ khai: ${invoiceWarnings.missingIndicatorCount} • Chưa liên kết chứng từ: ${invoiceWarnings.unlinkedCount}`}
            </span>
            <Button
              variant="outline"
              icon={<ArrowRight size={16} />}
              onClick={() => navigateTo(`${FINANCE_PAGE_META.statutory.path}?view=declarations`)}
            >
              Kiểm tra tại BCTC &amp; Thuế
            </Button>
          </div>
        </Alert>
      )}

      {isError && (
        <Alert variant="danger" title="Không thể tải danh sách hóa đơn GTGT">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && invoices.length === 0}
        onRetry={() => refetch()}
        empty={invoices.length === 0}
        emptyText='Chưa có hóa đơn thuế GTGT nào. Bấm "Tải XML HĐĐT" để bóc tách tự động từ file XML Tổng cục Thuế.'
      >
        <TaxInvoicesTable
          invoices={invoices}
          onEdit={(inv) => {
            setEditingInvoice(inv);
            setInitialXmlMode(false);
            setDrawerOpen(true);
          }}
          onDelete={setDeletingInvoice}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      </TabState>

      <TaxInvoiceDrawer
        isOpen={drawerOpen}
        invoice={editingInvoice}
        accounts={accounts}
        initialShowXml={initialXmlMode}
        onClose={() => {
          setDrawerOpen(false);
          setEditingInvoice(null);
        }}
        onSaved={async () => {
          await refetch();
        }}
      />

      <ConfirmDelete
        isOpen={Boolean(deletingInvoice)}
        onClose={() => setDeletingInvoice(null)}
        title="Xóa hóa đơn thuế GTGT"
        pending={deleting}
        onConfirm={handleConfirmDelete}
      >
        Xác nhận xóa hóa đơn{' '}
        <strong>
          {deletingInvoice?.invoiceSeries}-{deletingInvoice?.invoiceNumber}
        </strong>
        ?
      </ConfirmDelete>

      <ImportExcelDrawer
        isOpen={importExcelOpen}
        onClose={() => setImportExcelOpen(false)}
        onImported={async () => {
          await refetch();
        }}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
