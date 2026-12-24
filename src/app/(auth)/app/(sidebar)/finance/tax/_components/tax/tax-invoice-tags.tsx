'use client';

import { Eye } from 'lucide-react';
import { Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, TAX_INVOICE_DIRECTION_MAP, VAT_RATE_MAP } from '@/config/finance';
import { SETTLEMENT_STATUS_MAP } from '@/config/finance-settlement';
import type { TaxInvoice, TaxInvoiceStatus } from '@/types';
import { INVOICE_DEDUCTIBLE_BADGE_MAP, INVOICE_STATUS_MAP } from './tax.constants';

export function DirectionTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = TAX_INVOICE_DIRECTION_MAP[invoice.direction];
  return (
    <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>
      {meta?.shortLabel || invoice.direction}
    </Tag>
  );
}

export function DeductibleTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = INVOICE_DEDUCTIBLE_BADGE_MAP[invoice.isTaxDeductible ? 'true' : 'false'];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel}</Tag>;
}

export function StatusTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = INVOICE_STATUS_MAP[invoice.status as TaxInvoiceStatus];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.label || invoice.status}</Tag>;
}

export function VatRateTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = VAT_RATE_MAP[invoice.vatRate];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel || invoice.vatRate}</Tag>;
}

export function SettlementTag({ invoice }: { invoice: TaxInvoice }) {
  const meta = invoice.settlementStatus ? SETTLEMENT_STATUS_MAP[invoice.settlementStatus] : null;
  return meta ? <Tag tone={meta.tone}>{meta.label}</Tag> : <span className="text-xs text-slate-400">-</span>;
}

export function VoucherLink({
  invoice,
  emptyText,
  onOpen,
}: {
  invoice: TaxInvoice;
  emptyText: string;
  onOpen: (voucherId: number) => void;
}) {
  const voucherId = invoice.voucherId;
  if (!voucherId) return <span className="text-xs text-slate-400">{emptyText}</span>;
  return (
    <button
      type="button"
      onClick={() => onOpen(voucherId)}
      className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-primary hover:underline"
    >
      <Eye size={12} />
      {invoice.voucherNo || `#${voucherId}`}
    </button>
  );
}
