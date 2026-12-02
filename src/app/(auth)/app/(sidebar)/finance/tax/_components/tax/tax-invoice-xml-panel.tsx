'use client';

import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCode2, Upload } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Tag } from '@/components-remake';
import { parseTaxInvoiceXml } from '@/actions';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { VAT_RATE_MAP } from '@/config/finance';
import type { ParsedEinvoiceXml, TaxInvoiceDirection } from '@/types';
import { cn, formatCurrency, showErrorToast, showSuccessToast } from '@/utils';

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const { th, td, num } = LEDGER_CLASS;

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
              {parsedXml.suggestedCustomerId && <Tag tone="green">{`Khớp KH #${parsedXml.suggestedCustomerId}`}</Tag>}
              {parsedXml.suggestedSupplierId && <Tag tone="blue">{`Khớp NCC #${parsedXml.suggestedSupplierId}`}</Tag>}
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

          {parsedXml.vatBreakdown.length > 0 && (
            <LedgerTable caption="Đa thuế suất đọc từ XML hóa đơn" cols={['w-[28%]', 'w-[24%]', 'w-[24%]', 'w-[24%]']} tableClassName="min-w-[36rem]">
              <thead className={LEDGER_CLASS.head}>
                <tr>
                  <th scope="col" className={th}>Nhóm thuế suất</th>
                  <th scope="col" className={cn(th, 'text-right')}>Tiền chưa thuế</th>
                  <th scope="col" className={cn(th, 'text-right')}>Thuế GTGT</th>
                  <th scope="col" className={cn(th, 'text-right')}>Thành tiền</th>
                </tr>
              </thead>
              <tbody className={LEDGER_CLASS.body}>
                {parsedXml.vatBreakdown.map((b, idx) => (
                  <tr key={idx} className={LEDGER_CLASS.row}>
                    <td className={td}>{b.itemName || VAT_RATE_MAP[b.vatRate]?.shortLabel || b.vatRate}</td>
                    <td className={cn(td, num)}>{formatCurrency(b.taxableAmount)}</td>
                    <td className={cn(td, num)}>{formatCurrency(b.vatAmount)}</td>
                    <td className={cn(td, num, 'font-semibold')}>{formatCurrency(b.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </LedgerTable>
          )}
        </div>
      )}
    </div>
  );
}
