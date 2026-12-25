'use client';

import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCode2, Upload } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Tag } from '@/components-remake';
import { parseTaxInvoiceXml } from '@/actions';
import { useCan } from '@/hooks';
import { InvoiceLinesPreview, useSupplierName, VatBreakdownTable } from '@/components/finance/tax-invoice';
import type { ParsedEinvoiceXml, TaxInvoiceDirection } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';

interface TaxInvoiceXmlPanelProps {
  direction: TaxInvoiceDirection;
  parsedXml: ParsedEinvoiceXml | null;
  onParsed: (data: ParsedEinvoiceXml) => void;
}

export function TaxInvoiceXmlPanel({
  direction,
  parsedXml,
  onParsed,
}: TaxInvoiceXmlPanelProps) {
  // Đọc XML là một bước tạo chứng từ: cần quyền finance_voucher:create
  const canParseXml = useCan().can('finance_voucher:create');
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const supplierName = useSupplierName(parsedXml?.suggestedSupplierId ?? null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xml')) {
      showErrorToast('Vui lòng chọn tệp XML hóa đơn điện tử (.xml)');
      return;
    }
    setParsing(true);
    try {
      const result = await parseTaxInvoiceXml(file, direction);
      onParsed(result);
      showSuccessToast('Đã đọc tự động dữ liệu XML hóa đơn điện tử');
    } catch (err) {
      showErrorToast(err, 'Không thể đọc tệp XML hóa đơn điện tử');
    } finally {
      setParsing(false);
    }
  };

  if (!canParseXml) return null;

  return (
    <div className="space-y-3 rounded-block border border-dashed border-primary/40 bg-primary/5 p-3.5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <FileCode2 size={18} className="shrink-0 text-primary" />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Đọc XML Hóa đơn Điện tử Chuẩn Tổng cục Thuế (GDT)
            </div>
            <div className="text-xs text-slate-500">
              Tự động bóc tách Ký hiệu, Số HĐ, MST đối tác, Tiền hàng &amp; Đa thuế suất GTGT
            </div>
          </div>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".xml,text/xml,application/xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              handleFile(file);
            }}
          />
          <Button loading={parsing} icon={<Upload size={16} />} onClick={() => inputRef.current?.click()}>
            Chọn file XML HĐĐT
          </Button>
        </div>
      </div>

      {parsedXml && (
        <div className="space-y-2 rounded-block border border-slate-200 bg-white p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <CheckCircle2 size={14} />
              Đã nạp dữ liệu XML: {parsedXml.invoiceSeries || ''}-{parsedXml.invoiceNumber || ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {parsedXml.isDuplicate && <Tag tone="red">Trùng hóa đơn đã tồn tại</Tag>}
              {parsedXml.suggestedCustomerId && <Tag tone="green">Đã khớp khách hàng</Tag>}
              {parsedXml.suggestedSupplierId && <Tag tone="blue">{supplierName ? `Khớp NCC ${supplierName}` : 'Đã khớp nhà cung cấp'}</Tag>}
            </div>
          </div>

          {parsedXml.warnings.length > 0 && (
            <Alert variant="warning" icon={<AlertTriangle size={14} />}>
              <ul className="list-disc space-y-0.5 pl-4">
                {parsedXml.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </Alert>
          )}

          <VatBreakdownTable items={parsedXml.vatBreakdown} />
          <InvoiceLinesPreview lines={parsedXml.lines} />
        </div>
      )}
    </div>
  );
}
