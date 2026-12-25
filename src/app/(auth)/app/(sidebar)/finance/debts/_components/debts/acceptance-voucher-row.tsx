'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Button, Select, Tag } from '@/components-remake';
import { getTaxInvoices, updateTaxInvoice } from '@/actions';
import { VOUCHER_STATUS_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { VoucherSummary } from '@/types';
import { formatCurrency, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';

interface AcceptanceVoucherRowProps {
  voucher: VoucherSummary;
  onOpen: () => void;
  onEdit: () => void;
  onAttached: () => Promise<void>;
}

/** Chọn một hóa đơn đầu ra chưa gắn để trỏ vào chứng từ đã ghi sổ */
function AttachInvoice({ voucher, onAttached }: Pick<AcceptanceVoucherRowProps, 'voucher' | 'onAttached'>) {
  const queryClient = useQueryClient();
  const [invoiceId, setInvoiceId] = useState('');
  const [saving, setSaving] = useState(false);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['finance', 'tax-invoices', 'unlinked-output'],
    queryFn: () => getTaxInvoices({ direction: 'output', status: 'active', unlinked: true, limit: 100 }),
  });

  // Hóa đơn cùng khách hàng đưa lên đầu
  const sameCustomer = (customerId: number | null) => (customerId === voucher.customerId ? 0 : 1);
  const options = [...(data?.items || [])]
    .sort((a, b) => sameCustomer(a.customerId) - sameCustomer(b.customerId))
    .map((invoice) => ({
      value: String(invoice.id),
      label: `${invoice.invoiceSeries}-${invoice.invoiceNumber} • ${formatCurrency(invoice.totalAmount)}`,
      hint: `${dayjs(invoice.invoiceDate).format('DD/MM/YYYY')} • ${invoice.partnerName}`,
    }));

  const submit = async () => {
    setSaving(true);
    try {
      await updateTaxInvoice(Number(invoiceId), { voucherId: voucher.id });
      showSuccessToast(`Đã gắn hóa đơn vào ${voucher.voucherNo}`);
      void queryClient.invalidateQueries({ queryKey: ['finance-tax-invoices'] });
      await onAttached();
    } catch (err) {
      showErrorToast(err, 'Không thể gắn hóa đơn');
    } finally {
      setSaving(false);
    }
  };

  if (isError) return <p className="text-xs text-rose-600">{getErrorMessage(error)}</p>;
  if (!isLoading && options.length === 0) {
    return <p className="text-xs text-slate-500">Chưa có hóa đơn đầu ra nào chưa gắn. Thêm hóa đơn ở mục Thuế trước.</p>;
  }
  return (
    <div className="space-y-2">
      <Select
        side
        searchable
        label="Hóa đơn đầu ra"
        placeholder="Chọn hóa đơn"
        loading={isLoading}
        value={invoiceId}
        options={options}
        onChange={setInvoiceId}
      />
      <Button disabled={!invoiceId} loading={saving} onClick={submit}>
        Xác nhận gắn
      </Button>
    </div>
  );
}

export function AcceptanceVoucherRow({ voucher, onOpen, onEdit, onAttached }: AcceptanceVoucherRowProps) {
  const canUpdate = useCan().can('finance_voucher:update');
  const [attaching, setAttaching] = useState(false);
  const statusMeta = VOUCHER_STATUS_MAP[voucher.status];

  return (
    <li className="space-y-2 rounded-block border border-slate-200/80 bg-white p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-11 cursor-pointer items-center font-mono font-bold text-primary underline md:min-h-0"
          >
            {voucher.voucherNo}
          </button>
          <Tag tone={FINANCE_BADGE_TONE_MAP[statusMeta.variant]}>{statusMeta.shortLabel || statusMeta.label}</Tag>
        </div>
        <span className="font-mono font-bold tabular-nums text-slate-900">{formatCurrency(voucher.totalAmount)}</span>
      </div>
      <div className="text-xs text-slate-500 [overflow-wrap:anywhere]">
        {`${dayjs(voucher.voucherDate).format('DD/MM/YYYY')} • ${voucher.partnerName || voucher.projectName || voucher.description}`}
      </div>
      {canUpdate && voucher.status === 'draft' && (
        <Button variant="outline" onClick={onEdit}>
          Mở để gắn hóa đơn
        </Button>
      )}
      {canUpdate && voucher.status === 'posted' &&
        (attaching ? (
          <AttachInvoice voucher={voucher} onAttached={onAttached} />
        ) : (
          <Button variant="outline" onClick={() => setAttaching(true)}>
            Gắn hóa đơn
          </Button>
        ))}
    </li>
  );
}
