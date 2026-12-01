'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { Button, IconAction, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, TAX_INVOICE_DIRECTION_MAP, VAT_RATE_MAP } from '@/config/finance';
import { formatCurrency } from '@/utils/currency';
import type { TaxInvoice } from '@/types';

export interface AccountantInvoiceListProps {
  linkedInvoices: TaxInvoice[];
  onGenerateVatLineFromInvoice: (invoice: TaxInvoice) => void;
  onUnlinkInvoice: (invoiceId: number) => void;
  disabled?: boolean;
}

export function AccountantInvoiceList({
  linkedInvoices,
  onGenerateVatLineFromInvoice,
  onUnlinkInvoice,
  disabled = false,
}: AccountantInvoiceListProps) {
  if (linkedInvoices.length === 0) return null;

  return (
    <div className="space-y-2">
      {linkedInvoices.map((inv) => {
        const dirMeta = TAX_INVOICE_DIRECTION_MAP[inv.direction];
        const vatMeta = VAT_RATE_MAP[inv.vatRate];
        return (
          <div
            key={inv.id}
            className="flex flex-col justify-between gap-2 rounded-block border border-slate-200/80 bg-white p-3 text-xs sm:flex-row sm:items-center"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag tone={FINANCE_BADGE_TONE_MAP[dirMeta?.variant || 'info']}>
                  {dirMeta?.shortLabel || inv.direction}
                </Tag>
                <span className="font-mono font-bold text-slate-900">
                  {inv.invoiceSeries} / {inv.invoiceNumber}
                </span>
                <span className="text-slate-500">({inv.invoiceDate})</span>
                <Tag tone={FINANCE_BADGE_TONE_MAP[vatMeta?.variant || 'default']}>
                  {`VAT ${vatMeta?.shortLabel || inv.vatRate}`}
                </Tag>
              </div>
              <div className="truncate text-slate-600">
                MST <span className="font-mono">{inv.partnerTaxCode}</span> — {inv.partnerName}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 sm:shrink-0">
              <div className="text-right font-mono tabular-nums">
                <div className="text-slate-500">
                  Chưa thuế: {formatCurrency(inv.taxableAmount)} | VAT:{' '}
                  {formatCurrency(inv.vatAmount)}
                </div>
                <div className="font-bold text-primary">{formatCurrency(inv.totalAmount)}</div>
              </div>
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() => onGenerateVatLineFromInvoice(inv)}
              >
                + Dòng VAT
              </Button>
              {!disabled && (
                <IconAction label="Gỡ liên kết hóa đơn" danger onClick={() => onUnlinkInvoice(inv.id)}>
                  <Trash2 size={14} />
                </IconAction>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
