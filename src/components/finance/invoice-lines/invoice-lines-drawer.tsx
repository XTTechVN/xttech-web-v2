'use client';

import { useState, useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookMarked, RefreshCw } from 'lucide-react';
import { getTaxInvoiceLines, reparseTaxInvoiceLines } from '@/actions/finance';
import { Alert } from '@/components';
import { Button, Drawer, DrawerBody, DrawerHeader, TabState } from '@/components-remake';
import type { ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import { useCan } from '@/hooks';
import type { Account, TaxInvoice, TaxInvoiceLines } from '@/types';
import { formatCurrency, showErrorToast, showSuccessToast } from '@/utils';
import { InvoiceLinesEditor } from './invoice-lines-editor';
import { MappingsSideDrawer } from './mappings-side-drawer';

/** Lệch làm tròn cho phép giữa tổng dòng và đầu hóa đơn (đồng) */
const TOLERANCE = 5;

const subscribeResize = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** Từ 1024px chừa chỗ bên trái cho drawer con (rộng tới 440px) */
const drawerWidth = () => (window.innerWidth >= 1024 ? Math.min(880, window.innerWidth - 464) : 880);

interface Props {
  invoice: TaxInvoice | null;
  accounts: Account[];
  onClose: () => void;
  onChanged: () => void;
  onCreateReceipt: (prefill: ReceiptPrefill) => void;
}

function LinesContent({ invoice, accounts, onChanged, onCreateReceipt }: Omit<Props, 'invoice' | 'onClose'> & { invoice: TaxInvoice }) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [showMappings, setShowMappings] = useState(false);
  const queryKey = ['finance', 'tax-invoice-lines', invoice.id];
  // Không tự tải lại để khỏi mất phần đang ghép dở; mở lại drawer thì tải mới
  const query = useQuery({
    queryKey,
    queryFn: () => getTaxInvoiceLines(invoice.id),
    staleTime: Infinity,
    gcTime: 0,
  });

  const apply = (data: TaxInvoiceLines) => {
    queryClient.setQueryData(queryKey, data);
    onChanged();
  };

  const reparse = useMutation({
    mutationFn: () => reparseTaxInvoiceLines(invoice.id),
    onSuccess: (data) => {
      showSuccessToast(`Đã đọc ${data.lines.length} dòng từ XML`);
      apply(data);
    },
    onError: (e) => showErrorToast(e, 'Không thể đọc lại dòng từ XML'),
  });

  const data = query.data;
  const supplierId = invoice.supplierId;
  const difference = data ? data.linesTotal - data.headerAmount : 0;

  const summary = data && (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm tabular-nums text-slate-600">
          Tổng dòng <strong className="text-slate-900">{formatCurrency(data.linesTotal)}</strong> · Đầu hóa đơn{' '}
          <strong className="text-slate-900">{formatCurrency(data.headerAmount)}</strong>
        </p>
        {supplierId && (
          <Button variant="outline" icon={<BookMarked size={16} />} onClick={() => setShowMappings(true)}>
            Ghép mã đã nhớ
          </Button>
        )}
      </div>
      {Math.abs(difference) > TOLERANCE && (
        <Alert variant="warning" title="Tổng dòng lệch với đầu hóa đơn">
          Lệch {formatCurrency(difference)}. Kiểm tra lại hóa đơn trước khi dùng.
        </Alert>
      )}
      {!supplierId && <Alert variant="info">Hóa đơn chưa gắn nhà cung cấp nên không nhớ được ghép mã. Chọn nhà cung cấp ở phần Sửa hóa đơn.</Alert>}
    </>
  );

  return (
    <>
      {data && data.lines.length > 0 ? (
        <InvoiceLinesEditor
          key={query.dataUpdatedAt}
          invoice={invoice}
          lines={data.lines}
          accounts={accounts}
          summary={summary}
          onSaved={apply}
          onCreateReceipt={onCreateReceipt}
        />
      ) : (
        <DrawerBody>
          <div className="pt-4">
            <TabState
              loading={query.isLoading}
              error={query.isError}
              onRetry={() => query.refetch()}
              empty
              emptyText={invoice.xmlFileUrl ? 'Hóa đơn chưa có dòng hàng.' : 'Hóa đơn chưa có dòng hàng và không có tệp XML. Tải XML ở phần Sửa hóa đơn.'}
              emptyAction={
                invoice.xmlFileUrl && can('finance_voucher:update') ? (
                  <Button icon={<RefreshCw size={16} />} loading={reparse.isPending} onClick={() => reparse.mutate()}>
                    Đọc lại dòng từ XML
                  </Button>
                ) : undefined
              }
            >
              {null}
            </TabState>
          </div>
        </DrawerBody>
      )}
      {supplierId && (
        <MappingsSideDrawer
          isOpen={showMappings}
          supplierId={supplierId}
          onClose={() => setShowMappings(false)}
        />
      )}
    </>
  );
}

export function InvoiceLinesDrawer({ invoice, accounts, onClose, onChanged, onCreateReceipt }: Props) {
  const width = useSyncExternalStore(subscribeResize, drawerWidth, () => 880);
  const title = invoice ? `Dòng hàng & ghép mã ${invoice.invoiceSeries}-${invoice.invoiceNumber}` : 'Dòng hàng & ghép mã';
  return (
    <Drawer isOpen={Boolean(invoice)} onClose={onClose} label={title} width={width}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {invoice && (
        <LinesContent key={invoice.id} invoice={invoice} accounts={accounts} onChanged={onChanged} onCreateReceipt={onCreateReceipt} />
      )}
    </Drawer>
  );
}
