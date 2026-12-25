'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { updateTaxInvoiceDueDate } from '@/actions';
import type { TaxInvoice } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';

const formatDue = (value: string) => dayjs(value).format('DD/MM/YYYY');

/** Hạn thanh toán của hóa đơn đầu vào; hóa đơn đầu ra không có hạn phải trả */
export function DueDateText({ invoice }: { invoice: TaxInvoice }) {
  if (invoice.direction !== 'input') return <span className="text-slate-400">---</span>;
  if (!invoice.effectiveDueDate) return <span className="text-slate-500">Chưa có hạn</span>;
  return (
    <span className="flex flex-col">
      <span className="font-mono tabular-nums text-slate-900">{formatDue(invoice.effectiveDueDate)}</span>
      <span className="text-xs text-slate-500">{invoice.dueDate ? 'Đặt tay' : 'Theo số ngày được nợ'}</span>
    </span>
  );
}

function DueDateForm({
  invoice,
  onClose,
  onSaved,
}: {
  invoice: TaxInvoice;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState((invoice.dueDate || invoice.effectiveDueDate || '').slice(0, 10));
  const [saving, setSaving] = useState<'save' | 'reset' | null>(null);

  const submit = async (dueDate: string | null) => {
    setSaving(dueDate ? 'save' : 'reset');
    try {
      await updateTaxInvoiceDueDate(invoice.id, { dueDate });
      showSuccessToast(dueDate ? 'Đã đổi hạn thanh toán' : 'Đã đưa hạn thanh toán về mặc định');
      void queryClient.invalidateQueries({ queryKey: ['finance'] });
      void queryClient.invalidateQueries({ queryKey: ['finance-ar-ap-aging'] });
      onSaved();
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể đổi hạn thanh toán');
    } finally {
      setSaving(null);
    }
  };

  return (
    <>
      <DrawerBody>
        <div className="space-y-3">
          <DateTimeField
            label="Hạn thanh toán"
            value={value}
            onChange={setValue}
            min={invoice.invoiceDate.slice(0, 10)}
          />
          <p className="text-xs text-slate-500">
            Về mặc định: hạn tính bằng ngày hóa đơn cộng số ngày được nợ của nhà cung cấp.
          </p>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={!invoice.dueDate || saving !== null}
            loading={saving === 'reset'}
            onClick={() => submit(null)}
          >
            Về mặc định
          </Button>
          <Button disabled={!value || saving !== null} loading={saving === 'save'} onClick={() => submit(value)}>
            Lưu hạn
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function DueDateDrawer({
  invoice,
  onClose,
  onSaved,
}: {
  invoice: TaxInvoice | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Drawer isOpen={Boolean(invoice)} onClose={onClose} label="Đổi hạn thanh toán" width={420}>
      <DrawerHeader
        title="Đổi hạn thanh toán"
        description={invoice ? `${invoice.invoiceSeries}-${invoice.invoiceNumber} • ${invoice.partnerName}` : undefined}
        onClose={onClose}
      />
      {invoice && <DueDateForm key={invoice.id} invoice={invoice} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}
