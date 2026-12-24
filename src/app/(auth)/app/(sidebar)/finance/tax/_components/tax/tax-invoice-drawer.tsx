'use client';

import React from 'react';
import { Drawer, DrawerHeader } from '@/components-remake';
import type { Account, TaxInvoice } from '@/types';
import { TaxInvoiceDrawerForm } from './tax-invoice-drawer-form';

interface TaxInvoiceDrawerProps {
  isOpen: boolean;
  invoice: TaxInvoice | null;
  accounts: Account[];
  initialShowXml?: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  /** Mở dòng hàng & ghép mã của hóa đơn đầu vào đang xem */
  onOpenLines: (invoice: TaxInvoice) => void;
}

export function TaxInvoiceDrawer({
  isOpen,
  invoice,
  accounts,
  initialShowXml = false,
  onClose,
  onSaved,
  onOpenLines,
}: TaxInvoiceDrawerProps) {
  const title = invoice
    ? `Cập nhật Hóa đơn ${invoice.invoiceSeries}-${invoice.invoiceNumber}`
    : initialShowXml
      ? 'Đọc XML & Lưu Hóa đơn Điện tử'
      : 'Thêm mới Hóa đơn Thuế GTGT';

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title} width={672}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {isOpen && (
        <TaxInvoiceDrawerForm
          key={invoice ? `edit-${invoice.id}` : `new-${initialShowXml}`}
          invoice={invoice}
          accounts={accounts}
          onClose={onClose}
          onSaved={onSaved}
          onOpenLines={onOpenLines}
        />
      )}
    </Drawer>
  );
}
