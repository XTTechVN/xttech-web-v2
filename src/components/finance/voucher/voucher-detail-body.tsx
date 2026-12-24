'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Alert } from '@/components';
import { Tag } from '@/components-remake';
import { getVoucherStatutoryImpact } from '@/actions';
import { useCan } from '@/hooks';
import {
  FINANCE_BADGE_TONE_MAP,
  getTaxDeductibleBadge,
  STATUTORY_FILING_STATUS_MAP,
  VAT_RATE_MAP,
  VOUCHER_STATUS_MAP,
  VOUCHER_TYPE_MAP,
} from '@/config/finance';
import { formatCurrency } from '@/utils/currency';
import { getFileUrl } from '@/utils/string';
import type { VoucherDetail } from '@/types';
import { VoucherDetailLines } from './voucher-detail-lines';

export interface VoucherDetailBodyProps {
  voucher: VoucherDetail;
}

export function VoucherDetailBody({ voucher }: VoucherDetailBodyProps) {
  const canViewStatutoryTax = useCan().can('finance_statutory:read');

  const { data: statutoryImpacts = [] } = useQuery({
    queryKey: ['finance', 'statutory', 'voucher-impact', voucher.id],
    queryFn: () => getVoucherStatutoryImpact(voucher.id),
    enabled: voucher.status === 'posted' && canViewStatutoryTax,
    staleTime: 30_000,
  });

  const statusMeta = VOUCHER_STATUS_MAP[voucher.status];
  const typeMeta = VOUCHER_TYPE_MAP[voucher.voucherType];
  const taxBadge = getTaxDeductibleBadge(voucher.isTaxDeductible);
  const isCashVoucher =
    voucher.voucherType === 'cash_receipt' || voucher.voucherType === 'cash_payment';
  const fundOrBankLabel = isCashVoucher
    ? 'Quỹ Tiền mặt (TK 1111)'
    : voucher.bankAccountNumber
      ? `${voucher.bankName || ''} - ${voucher.bankAccountNumber}`
      : '---';

  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        {typeMeta && (
          <Tag tone={FINANCE_BADGE_TONE_MAP[typeMeta.variant]}>{typeMeta.shortLabel || typeMeta.label}</Tag>
        )}
        {statusMeta && (
          <Tag tone={FINANCE_BADGE_TONE_MAP[statusMeta.variant]}>{statusMeta.shortLabel || statusMeta.label}</Tag>
        )}
        <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>{taxBadge.shortLabel || taxBadge.label}</Tag>
        {voucher.approvedById && (
          <Tag tone="blue">{`Đã duyệt nội bộ: ${voucher.approvedByName || 'Quản lý'}`}</Tag>
        )}
        {isCashVoucher && voucher.cashierConfirmedById && (
          <Tag tone="green">{`Thủ quỹ xác nhận: ${voucher.cashierConfirmedByName || 'Thủ quỹ'}`}</Tag>
        )}
      </div>

      {voucher.nonCashWarning && (
        <Alert variant="warning" title="Cảnh báo thanh toán tiền mặt ≥ ngưỡng quy định">
          {voucher.nonCashWarningMessage ||
            'Chứng từ chi tiền mặt có giá trị lớn (hoặc cộng dồn trong ngày ≥ 5 triệu), cần lưu ý điều kiện thanh toán không dùng tiền mặt khi kê khai thuế.'}
        </Alert>
      )}

      {!!voucher.invoiceGoodsMismatch && (
        <Alert variant="warning" title="Tiền hàng trên chứng từ lệch với hóa đơn">
          Tiền hàng trên chứng từ {voucher.invoiceGoodsMismatch > 0 ? 'cao hơn' : 'thấp hơn'} tiền
          hàng trên hóa đơn{' '}
          <strong className="font-mono tabular-nums">
            {formatCurrency(Math.abs(voucher.invoiceGoodsMismatch))}
          </strong>
          . Vui lòng kiểm tra lại trước khi ghi sổ.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-block border border-slate-200/80 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Ngày chứng từ / Ghi sổ</div>
          <div className="mt-0.5 font-semibold tabular-nums text-slate-900">
            {voucher.voucherDate} / {voucher.postingDate}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Hóa đơn GTGT &amp; Thuế TNDN</div>
          <div className="mt-0.5 flex flex-wrap gap-1">
            <Tag tone={voucher.hasValidInvoice ? 'blue' : 'slate'}>
              {voucher.hasValidInvoice ? 'Có HĐ GTGT' : 'Không HĐ'}
            </Tag>
            <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>{taxBadge.shortLabel || taxBadge.label}</Tag>
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Quỹ / Tài khoản NH</div>
          <div className="mt-0.5 font-semibold text-slate-900">{fundOrBankLabel}</div>
        </div>
        <div className="min-w-0">
          <div className="text-xs text-slate-500">Đối tượng / Công trình</div>
          <div className="mt-0.5 truncate font-semibold text-slate-900">
            {voucher.partnerName || voucher.contactName || '---'}
            {voucher.projectName ? ` • ${voucher.projectName}` : ''}
          </div>
        </div>
        <div className="border-t border-slate-100 pt-2 sm:col-span-2 lg:col-span-4">
          <span className="text-slate-500">Diễn giải: </span>
          <span className="font-medium text-slate-800">{voucher.description}</span>
        </div>
        {(voucher.approvedById || voucher.cashierConfirmedById) && (
          <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-2 text-xs sm:col-span-2 lg:col-span-4">
            {voucher.approvedById && (
              <div>
                <span className="text-slate-500">Duyệt chi nội bộ: </span>
                <span className="font-semibold text-sky-700">
                  {voucher.approvedByName || 'Quản lý'}
                </span>
                {voucher.approvalNote ? ` (${voucher.approvalNote})` : ''}
              </div>
            )}
            {voucher.cashierConfirmedById && (
              <div>
                <span className="text-slate-500">Thủ quỹ xác nhận: </span>
                <span className="font-semibold text-emerald-700">
                  {voucher.cashierConfirmedByName || 'Thủ quỹ'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <VoucherDetailLines voucher={voucher} />

      {voucher.taxInvoices.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-semibold text-slate-700">Hóa đơn GTGT liên kết:</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {voucher.taxInvoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 rounded-control border border-slate-200 bg-white p-2.5"
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold text-slate-900">
                    {inv.invoiceSeries}/{inv.invoiceNumber} ({inv.invoiceDate})
                  </div>
                  <div className="truncate text-slate-500">
                    {inv.partnerTaxCode} — {inv.partnerName}
                  </div>
                </div>
                <div className="flex-none text-right font-mono tabular-nums">
                  <div className="text-slate-500">
                    VAT {VAT_RATE_MAP[inv.vatRate]?.shortLabel}: {formatCurrency(inv.vatAmount)}
                  </div>
                  <div className="font-bold text-primary">{formatCurrency(inv.totalAmount)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {voucher.attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {voucher.attachments.map((att, idx) => (
            <a
              key={`${att.fileUrl}-${idx}`}
              href={getFileUrl(att.fileUrl)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-control border border-slate-200 bg-white px-3 py-1.5 font-medium text-primary hover:border-primary/40 md:min-h-9"
            >
              <ExternalLink size={14} className="flex-none" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{att.fileName}</span>
            </a>
          ))}
        </div>
      )}

      {statutoryImpacts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-block border border-primary/20 bg-primary/5 p-2.5">
          <span className="font-semibold text-primary">Đang được tổng hợp trên hồ sơ thuế / BCTC:</span>
          {statutoryImpacts.map((imp) => {
            const st = STATUTORY_FILING_STATUS_MAP[imp.status] ?? STATUTORY_FILING_STATUS_MAP.draft;
            return (
              <Tag key={imp.filingId} tone={FINANCE_BADGE_TONE_MAP[st.variant]}>
                {`${imp.formCode} (${imp.periodType === 'quarter' ? `Q${imp.periodIndex}` : `T${imp.periodIndex}`}/${imp.taxYear}) — ${st.shortLabel}`}
              </Tag>
            );
          })}
        </div>
      )}

      {voucher.voidReason && (
        <Alert variant="danger" title="Chứng từ đã hủy">
          Lý do: {voucher.voidReason}
        </Alert>
      )}
    </div>
  );
}
