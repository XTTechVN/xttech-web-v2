'use client';

import React from 'react';
import { Drawer, DrawerHeader } from '@/components-remake';
import type { ParsedEinvoiceXml, TaxInvoice, TaxInvoiceDirection } from '@/types';
import { TaxInvoiceFormBody } from './tax-invoice-form-body';

export interface TaxInvoiceFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: TaxInvoice | null;
  defaultDirection?: TaxInvoiceDirection;
  defaultVoucherId?: number | null;
  prefillXml?: ParsedEinvoiceXml | null;
  onSuccess?: (invoice: TaxInvoice) => void;
}

/** Mở chồng trên drawer chứng từ: Esc chỉ đóng lớp trên cùng */
export function TaxInvoiceFormDrawer({
  isOpen,
  onClose,
  initialData,
  defaultDirection,
  defaultVoucherId,
  prefillXml,
  onSuccess,
}: TaxInvoiceFormDrawerProps) {
  const title = initialData ? 'Cập nhật Hóa đơn GTGT' : 'Thêm Hóa đơn GTGT / Đọc XML HĐĐT';

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title} width={640}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {isOpen && (
        <TaxInvoiceFormBody
          key={`${initialData?.id ?? 'new'}-${defaultDirection ?? 'input'}-${defaultVoucherId ?? ''}`}
          initialData={initialData}
          defaultDirection={defaultDirection}
          defaultVoucherId={defaultVoucherId}
          prefillXml={prefillXml}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Drawer>
  );
}
