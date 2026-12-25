'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, FileCode2, Plus, Sparkles, Upload } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Select, Tag } from '@/components-remake';
import { createTaxInvoice, parseTaxInvoiceXml } from '@/actions/finance';
import { useCan } from '@/hooks';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import {
  fillVatBreakdownRates,
  getMissingInvoiceFields,
  mapParsedInvoiceFields,
} from '@/utils/einvoice-xml';
import type {
  ParsedEinvoiceXml,
  TaxInvoice,
  TaxInvoiceDirection,
  VoucherType,
} from '@/types';
import {
  InvoiceLinesPreview,
  replacedNoticeText,
  VatBreakdownTable,
} from '@/components/finance/tax-invoice';
import { AccountantInvoiceList } from './accountant-invoice-list';

export interface AccountantInvoiceTabProps {
  hasValidInvoice: boolean;
  hasVatInputLine: boolean;
  voucherType: VoucherType;
  vatLineTotal: number;
  linkedInvoices: TaxInvoice[];
  availableInvoices: TaxInvoice[];
  onLinkInvoice: (invoice: TaxInvoice) => void;
  onUnlinkInvoice: (invoiceId: number) => void;
  onGenerateVatLineFromInvoice: (invoice: TaxInvoice) => void;
  onOpenCreateInvoice?: (prefill?: ParsedEinvoiceXml | null) => void;
  disabled?: boolean;
}

export function AccountantInvoiceTab({
  hasValidInvoice,
  hasVatInputLine,
  voucherType,
  vatLineTotal,
  linkedInvoices,
  availableInvoices,
  onLinkInvoice,
  onUnlinkInvoice,
  onGenerateVatLineFromInvoice,
  onOpenCreateInvoice,
  disabled = false,
}: AccountantInvoiceTabProps) {
  // Đọc XML là một bước tạo chứng từ: cần quyền finance_voucher:create
  const canParseXml = useCan().can('finance_voucher:create');
  const xmlInputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const [lastParsed, setLastParsed] = useState<ParsedEinvoiceXml | null>(null);

  const defaultDirection: TaxInvoiceDirection =
    voucherType === 'cash_receipt' || voucherType === 'bank_receipt' ? 'output' : 'input';
  const requiresInvoice = hasValidInvoice && (hasVatInputLine || vatLineTotal > 0);

  const missingFields = lastParsed
    ? getMissingInvoiceFields(mapParsedInvoiceFields(lastParsed))
    : [];
  // Đã lưu qua form nhập tay thì ẩn thẻ để không lưu trùng
  const isParsedLinked = Boolean(
    lastParsed?.xmlFileUrl &&
      // Hóa đơn điều chỉnh lưu xong không gắn vào chứng từ, chỉ nằm trong danh sách chưa liên kết
      [...linkedInvoices, ...availableInvoices].some((inv) => inv.xmlFileUrl === lastParsed.xmlFileUrl),
  );

  // Hóa đơn điều chỉnh phải chọn hóa đơn gốc: không tự lưu, chuyển sang form đầy đủ
  const needsOriginal = lastParsed?.relationType === 'adjust';
  const replaced = lastParsed?.xmlRawMeta?.invoiceRelation;

  const handleXmlUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsing(true);
    try {
      const parsed = await parseTaxInvoiceXml(file, defaultDirection);
      setLastParsed(parsed);
      const missing = getMissingInvoiceFields(mapParsedInvoiceFields(parsed));
      if (missing.length > 0) {
        showErrorToast(`XML thiếu: ${missing.join(', ')}. Vui lòng nhập bổ sung.`);
        onOpenCreateInvoice?.(parsed);
      } else {
        showSuccessToast(`Đã đọc XML hóa đơn số ${parsed.invoiceNumber}`);
      }
    } catch (err) {
      showErrorToast(err, 'Không thể đọc tệp XML hóa đơn điện tử');
    } finally {
      setParsing(false);
    }
  };

  const handleSaveParsedAsInvoice = async () => {
    if (!lastParsed) return;
    const fields = mapParsedInvoiceFields(lastParsed);
    const { vatRate } = fields;
    if (needsOriginal || getMissingInvoiceFields(fields).length > 0 || !vatRate) {
      onOpenCreateInvoice?.(lastParsed);
      return;
    }
    setParsing(true);
    try {
      const created = await createTaxInvoice({
        direction: lastParsed.direction,
        invoiceTemplateCode: lastParsed.invoiceTemplateCode,
        invoiceSeries: fields.series,
        invoiceNumber: fields.invoiceNumber,
        invoiceDate: fields.invoiceDate,
        partnerTaxCode: fields.partnerTaxCode,
        partnerName: fields.partnerName,
        partnerAddress: fields.partnerAddress || null,
        customerId: lastParsed.suggestedCustomerId ?? null,
        supplierId: lastParsed.suggestedSupplierId ?? null,
        taxableAmount: lastParsed.taxableAmount,
        vatRate,
        vatAmount: lastParsed.vatAmount,
        totalAmount: lastParsed.totalAmount,
        vatBreakdown: fillVatBreakdownRates(lastParsed.vatBreakdown, vatRate),
        isTaxDeductible: true,
        status: 'active',
        relatedInvoiceId: null,
        adjustmentReason: null,
        xmlFileUrl: lastParsed.xmlFileUrl,
        xmlRawMeta: lastParsed.xmlRawMeta,
        ...(lastParsed.lines?.length ? { lines: lastParsed.lines } : {}),
      });
      onLinkInvoice(created);
      onGenerateVatLineFromInvoice(created);
      setLastParsed(null);
      showSuccessToast('Đã lưu hóa đơn GTGT và tự sinh dòng thuế!');
    } catch (err) {
      showErrorToast(err, 'Lỗi lưu hóa đơn GTGT từ XML');
    } finally {
      setParsing(false);
    }
  };

  const unlinkedOptions = availableInvoices.filter(
    (inv) => !linkedInvoices.some((l) => l.id === inv.id),
  );

  return (
    <div className="space-y-3">
      <input
        ref={xmlInputRef}
        type="file"
        accept=".xml,text/xml,application/xml"
        onChange={handleXmlUpload}
        className="hidden"
      />

      {requiresInvoice && linkedInvoices.length === 0 && (
        <Alert variant="warning" title="Bắt buộc đính kèm Hóa đơn GTGT">
          Chứng từ đang bật <strong>Có Hóa đơn GTGT hợp lệ</strong> và có phát sinh thuế GTGT đầu vào (TK 133*:{' '}
          <strong>{formatCurrency(vatLineTotal)}</strong>). Hãy {canParseXml ? 'tải XML HĐĐT hoặc ' : ''}gắn hóa đơn trước khi lưu.
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-slate-200/80 bg-slate-50 p-3">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <FileCode2 size={16} className="text-primary shrink-0" />
          <span>
            {canParseXml ? (
              <>
                Đọc tự động tệp <strong>XML Hóa đơn điện tử (chuẩn Tổng cục Thuế)</strong> để tự điền MST, số hóa đơn và dòng thuế.
              </>
            ) : (
              'Hóa đơn GTGT của chứng từ'
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canParseXml && (
            <Button loading={parsing} disabled={disabled} icon={<Upload size={16} />} onClick={() => xmlInputRef.current?.click()}>
              Tải XML HĐĐT tự điền
            </Button>
          )}
          {onOpenCreateInvoice && (
            <Button variant="outline" disabled={disabled} icon={<Plus size={16} />} onClick={() => onOpenCreateInvoice(lastParsed)}>
              Nhập tay HĐĐT
            </Button>
          )}
        </div>
      </div>

      {lastParsed && !isParsedLinked && (
        <div className="space-y-2 rounded-block border border-emerald-300 bg-emerald-50/60 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-emerald-900 flex flex-wrap items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600" />
              Đã trích xuất XML: {lastParsed.invoiceSeries} - Số {lastParsed.invoiceNumber}
              {lastParsed.isDuplicate && <Tag tone="red">Cảnh báo: Trùng hóa đơn đã tồn tại</Tag>}
            </span>
            {/* Nhãn dài: cho xuống dòng để không tràn ở điện thoại */}
            <Button
              loading={parsing}
              disabled={disabled || ((needsOriginal || missingFields.length > 0) && !onOpenCreateInvoice)}
              icon={<Sparkles size={16} />}
              onClick={handleSaveParsedAsInvoice}
              className="h-auto min-h-11 max-w-full py-1.5 md:h-auto md:min-h-10 [&>span]:whitespace-normal"
            >
              {needsOriginal ? 'Chọn hóa đơn gốc & Lưu' : missingFields.length > 0 ? 'Nhập bổ sung & Lưu' : 'Lưu & Gắn vào chứng từ + Tạo dòng VAT'}
            </Button>
          </div>
          {needsOriginal && (
            <Alert variant="info">
              XML cho biết đây là hóa đơn điều chỉnh. Bấm &quot;Chọn hóa đơn gốc &amp; Lưu&quot; để chọn hóa đơn được điều chỉnh rồi mới lưu.
            </Alert>
          )}
          {replaced?.type === 'replace' && <Alert variant="warning">{replacedNoticeText(replaced)}</Alert>}
          {(missingFields.length > 0 || lastParsed.warnings.length > 0) && (
            <Alert variant="warning">
              {missingFields.length > 0 && <p>Còn thiếu: {missingFields.join(', ')}</p>}
              {lastParsed.warnings.map((warning, idx) => (
                <p key={idx}>{warning}</p>
              ))}
            </Alert>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-700">
            <div>Đối tác: <strong>{lastParsed.partnerName || lastParsed.xmlRawMeta?.sellerName || '---'}</strong></div>
            <div>MST: <strong className="font-mono">{lastParsed.partnerTaxCode || lastParsed.xmlRawMeta?.sellerTaxCode || '---'}</strong></div>
            <div className="font-mono tabular-nums">
              VAT: <strong>{formatCurrency(lastParsed.vatAmount)}</strong> / Tổng:{' '}
              <strong className="text-primary">{formatCurrency(lastParsed.totalAmount)}</strong>
            </div>
          </div>
          <VatBreakdownTable items={lastParsed.vatBreakdown} />
          <InvoiceLinesPreview lines={lastParsed.lines} />
        </div>
      )}

      {unlinkedOptions.length > 0 && (
        <div className="max-w-xl">
          <Select
            label="Hoặc gắn hóa đơn chưa liên kết:"
            disabled={disabled}
            placeholder="-- Chọn hóa đơn GTGT có sẵn --"
            value=""
            options={unlinkedOptions.map((inv) => ({
              value: String(inv.id),
              label: `${inv.invoiceSeries}/${inv.invoiceNumber} - ${inv.partnerName} (${formatCurrency(inv.totalAmount)})`,
            }))}
            onChange={(value) => {
              const found = unlinkedOptions.find((x) => x.id === Number(value));
              if (found) onLinkInvoice(found);
            }}
          />
        </div>
      )}

      <AccountantInvoiceList
        linkedInvoices={linkedInvoices}
        onGenerateVatLineFromInvoice={onGenerateVatLineFromInvoice}
        onUnlinkInvoice={onUnlinkInvoice}
        disabled={disabled}
      />
    </div>
  );
}
