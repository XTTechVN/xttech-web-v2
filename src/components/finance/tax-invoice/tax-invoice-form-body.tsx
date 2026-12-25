'use client';

import React, { useContext, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { Alert, Checkbox, Input } from '@/components';
import {
  Button,
  DateTimeField,
  DrawerBody,
  DrawerFooter,
  Select,
} from '@/components-remake';
import { FinanceShellContext } from '@/components/finance/shell/finance-shell-context';
import {
  createTaxInvoice,
  parseTaxInvoiceXml,
  updateTaxInvoice,
} from '@/actions/finance';
import { getCustomers } from '@/actions/customer';
import { VAT_RATE_MAP, VAT_RATE_OPTIONS } from '@/config/finance';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import {
  fillVatBreakdownRates,
  getMissingInvoiceFields,
  resolveVatBreakdown,
} from '@/utils/einvoice-xml';
import { useCan } from '@/hooks';
import { getLocalDateString } from '@/hooks/use-local-today';
import type {
  ParsedEinvoiceXml,
  TaxInvoice,
  TaxInvoiceDirection,
  VatRate,
} from '@/types';
import {
  applyXmlToForm,
  losesPartner,
  createInitialTaxInvoiceState,
  type TaxInvoiceFormState,
} from './tax-invoice.constants';
import {
  AdjustmentLinkFields,
  adjustmentError,
  adjustmentPayload,
  currentTaxPeriod,
  dropStaleOriginal,
  initialAdjustmentLink,
  isAdjusting,
  linkFromXml,
  MoneyField,
  readXmlRelation,
} from './adjustment-link';
import { InvoiceLinesPreview } from './invoice-lines-preview';
import { InvoiceSupplierSelect } from './invoice-supplier-select';
import { PartnerLostAlert } from './partner-lost-alert';
import { TaxPeriodFields } from './tax-period-fields';
import { VatBreakdownWarnings } from './vat-breakdown-warnings';

const DIRECTION_OPTIONS = [
  { value: 'input', label: 'Đầu vào (133)' },
  { value: 'output', label: 'Đầu ra (3331)' },
];

export interface TaxInvoiceFormBodyProps {
  initialData?: TaxInvoice | null;
  defaultDirection?: TaxInvoiceDirection;
  defaultVoucherId?: number | null;
  prefillXml?: ParsedEinvoiceXml | null;
  onClose: () => void;
  onSuccess?: (invoice: TaxInvoice) => void;
}

export function TaxInvoiceFormBody({
  initialData,
  defaultDirection = 'input',
  defaultVoucherId = null,
  prefillXml = null,
  onClose,
  onSuccess,
}: TaxInvoiceFormBodyProps) {
  const queryClient = useQueryClient();
  // Có shell thì làm mới cả báo cáo đọc cache ngoài prefix `['finance']`; không có thì chỉ vô hiệu hóa cache tài chính
  const shell = useContext(FinanceShellContext);
  // Đọc XML là một bước tạo chứng từ: cần quyền finance_voucher:create
  const canParseXml = useCan().can('finance_voucher:create');
  const xmlRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [form, setForm] = useState<TaxInvoiceFormState>(() =>
    createInitialTaxInvoiceState({
      initialData,
      prefillXml,
      defaultDirection,
      today: getLocalDateString(),
    }),
  );

  const [link, setLink] = useState(() => initialAdjustmentLink(initialData, prefillXml));
  const adjusting = isAdjusting(link, form.direction);
  const signedAmounts = adjusting || initialData?.status === 'adjusted'; // bản cũ chưa liên kết vẫn mang số âm
  const period = form.taxPeriodMonth ? { month: form.taxPeriodMonth, year: form.taxPeriodYear } : currentTaxPeriod();

  const patchForm = (patch: Partial<TaxInvoiceFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setLink((prev) => dropStaleOriginal(prev, form, { ...form, ...patch }, initialData));
  };

  const { data: customersRes } = useQuery({
    queryKey: ['finance', 'lookups', 'customers'],
    queryFn: () => getCustomers({ limit: 200 }),
    staleTime: 60_000,
  });
  const missingXmlFields = form.xmlWarnings ? getMissingInvoiceFields(form) : [];

  const breakdown = form.breakdownSource
    ? resolveVatBreakdown(form.breakdownSource, form)
    : null;

  const recomputeAmounts = (nextTaxable: number, nextRate: VatRate | '') => {
    if (!nextRate) {
      patchForm({ taxableAmount: nextTaxable, totalAmount: nextTaxable + form.vatAmount });
      return;
    }
    const pct = VAT_RATE_MAP[nextRate]?.numericRate ?? 0;
    const nextVat = Math.round((nextTaxable * pct) / 100);
    patchForm({
      taxableAmount: nextTaxable,
      vatRate: nextRate,
      vatAmount: nextVat,
      totalAmount: nextTaxable + nextVat,
    });
  };

  const handleParseXml = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsing(true);
    try {
      const parsed = await parseTaxInvoiceXml(file, form.direction);
      setForm((prev) => applyXmlToForm(prev, parsed, initialData));
      setLink((prev) => linkFromXml(dropStaleOriginal(prev, form, applyXmlToForm(form, parsed, initialData), initialData), parsed, initialData));
      showSuccessToast(`Đã tự điền từ XML hóa đơn ${parsed.invoiceNumber}`);
    } catch (err) {
      showErrorToast(err, 'Không thể đọc tệp XML');
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = getMissingInvoiceFields(form);
    const { vatRate } = form;
    if (missing.length > 0 || !vatRate) {
      showErrorToast(`Vui lòng nhập đủ: ${missing.join(', ')}.`);
      return;
    }
    const linkError = adjustmentError(link, form.direction);
    if (linkError) {
      showErrorToast(linkError);
      return;
    }
    setSubmitting(true);
    try {
      const d = new Date(form.invoiceDate);
      const payload = {
        voucherId: initialData?.voucherId ?? defaultVoucherId,
        direction: form.direction,
        invoiceTemplateCode: form.templateCode.trim() || null,
        invoiceSeries: form.series.trim(),
        invoiceNumber: form.invoiceNumber.trim(),
        invoiceDate: form.invoiceDate,
        partnerTaxCode: form.partnerTaxCode.trim(),
        partnerName: form.partnerName.trim(),
        partnerAddress: form.partnerAddress.trim() || null,
        customerId: form.customerId,
        supplierId: form.supplierId,
        taxableAmount: form.taxableAmount,
        vatRate,
        ...(breakdown ? { vatBreakdown: fillVatBreakdownRates(breakdown.items, vatRate) } : {}),
        vatAmount: form.vatAmount,
        totalAmount: form.totalAmount,
        isTaxDeductible: form.isTaxDeductible,
        xmlFileUrl: form.xmlFileUrl,
        xmlRawMeta: form.xmlRawMeta,
        // Hóa đơn điều chỉnh không gửi dòng hàng
        ...(form.lines?.length && !adjusting ? { lines: form.lines } : {}),
        ...adjustmentPayload(link, form.direction, !initialData),
      };
      // Sửa: chỉ gửi kỳ khi người dùng đổi; tạo mới: theo ngày hóa đơn
      const periodPatch = initialData
        ? form.taxPeriodMonth !== initialData.taxPeriodMonth || form.taxPeriodYear !== initialData.taxPeriodYear
          ? { taxPeriodMonth: form.taxPeriodMonth, taxPeriodYear: form.taxPeriodYear }
          : {}
        : adjusting
          ? { taxPeriodMonth: period.month, taxPeriodYear: period.year }
          : Number.isNaN(d.getTime())
          ? {}
          : { taxPeriodMonth: d.getMonth() + 1, taxPeriodYear: d.getFullYear() };
      const saved = initialData
        ? await updateTaxInvoice(initialData.id, { ...payload, ...periodPatch })
        : await createTaxInvoice({ ...payload, ...periodPatch });
      if (shell) await shell.refreshAll();
      else await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(initialData ? 'Đã cập nhật hóa đơn GTGT' : 'Đã thêm hóa đơn GTGT');
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Lỗi lưu hóa đơn GTGT');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
      <div className="space-y-3.5 pt-4">
      <input ref={xmlRef} type="file" accept=".xml,text/xml,application/xml" onChange={handleParseXml} className="hidden" />
      {canParseXml && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-primary/20 bg-primary/5 p-2.5">
          <span className="text-sm font-medium text-slate-700">Có sẵn file XML hóa đơn điện tử?</span>
          <Button loading={parsing} icon={<Upload size={16} />} onClick={() => xmlRef.current?.click()}>
            Tải XML tự điền
          </Button>
        </div>
      )}
      {losesPartner(form, initialData) && <PartnerLostAlert />}
      {form.isDuplicateXml && (
        <Alert variant="warning" title="Cảnh báo trùng hóa đơn">
          Số hóa đơn {form.series}/{form.invoiceNumber} của MST {form.partnerTaxCode} đã tồn tại trong hệ thống.
        </Alert>
      )}
      {form.xmlWarnings && form.xmlWarnings.length > 0 && (
        <Alert variant="warning" title="Cảnh báo khi đọc XML">
          <ul className="list-disc space-y-0.5 pl-4">
            {form.xmlWarnings.map((warning, idx) => (
              <li key={idx}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}
      {missingXmlFields.length > 0 && (
        <Alert variant="warning" title="XML thiếu dữ liệu, cần nhập trước khi lưu">
          {missingXmlFields.join(', ')}
        </Alert>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select label="Loại hóa đơn *" side value={form.direction} options={DIRECTION_OPTIONS} onChange={(v) => patchForm({ direction: v as TaxInvoiceDirection })} />
        <Input label="Mẫu số" fullWidth value={form.templateCode} onChange={(e) => patchForm({ templateCode: e.target.value })} />
        <DateTimeField label="Ngày hóa đơn *" value={form.invoiceDate.slice(0, 10)} onChange={(v) => patchForm({ invoiceDate: v })} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Ký hiệu hóa đơn *" fullWidth value={form.series} placeholder="1C24TAA" onChange={(e) => patchForm({ series: e.target.value })} />
        <Input label="Số hóa đơn *" fullWidth value={form.invoiceNumber} placeholder="00001234" onChange={(e) => patchForm({ invoiceNumber: e.target.value })} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Mã số thuế đối tác *" fullWidth value={form.partnerTaxCode} onChange={(e) => patchForm({ partnerTaxCode: e.target.value })} />
        {form.direction === 'input' ? (
          <InvoiceSupplierSelect value={form.supplierId} currentName={initialData?.supplierName} onChange={(sup) => patchForm({ supplierId: sup?.id ?? null, partnerName: sup?.name || form.partnerName, partnerTaxCode: sup?.taxCode || form.partnerTaxCode })} />
        ) : (
          <Select label="Khách hàng" side searchable value={form.customerId ? String(form.customerId) : ''} options={[{ value: '', label: '-- Tự nhập tay --' }, ...(customersRes?.items || []).map((c) => ({ value: String(c.id), label: c.name }))]} onChange={(v) => { const cust = (customersRes?.items || []).find((c) => c.id === Number(v)); patchForm({ customerId: cust?.id ?? null, partnerName: cust?.name || form.partnerName }); }} />
        )}
      </div>
      <Input label="Tên đơn vị *" fullWidth value={form.partnerName} onChange={(e) => patchForm({ partnerName: e.target.value })} />
      <Input label="Địa chỉ" fullWidth value={form.partnerAddress} onChange={(e) => patchForm({ partnerAddress: e.target.value })} />
      <AdjustmentLinkFields
        direction={form.direction}
        value={link}
        onChange={setLink}
        partnerTaxCode={form.partnerTaxCode}
        supplierId={form.supplierId}
        editing={initialData}
        xmlRelation={readXmlRelation(form.xmlRawMeta)}
      />
      <div className="grid grid-cols-2 gap-3">
        <MoneyField signed={signedAmounts} label="Chưa thuế *" value={form.taxableAmount} className="font-mono tabular-nums text-right" onChange={(v) => recomputeAmounts(v, form.vatRate)} />
        <Select label="Thuế suất *" side value={form.vatRate} placeholder="Chọn thuế suất" options={VAT_RATE_OPTIONS} onChange={(v) => (form.vatRate || !form.xmlWarnings ? recomputeAmounts(form.taxableAmount, v as VatRate) : patchForm({ vatRate: v as VatRate }))} />
        <MoneyField signed={signedAmounts} label="Tiền VAT" value={form.vatAmount} className="font-mono tabular-nums text-right" onChange={(v) => patchForm({ vatAmount: v, totalAmount: form.taxableAmount + v })} />
        <MoneyField signed={signedAmounts} label="Tổng tiền" value={form.totalAmount} className="font-mono tabular-nums text-right font-bold text-primary" onChange={(v) => patchForm({ totalAmount: v })} />
      </div>
      {(initialData || adjusting) && (
        <TaxPeriodFields month={period.month} year={period.year} onChange={(p) => patchForm({ taxPeriodMonth: p.month, taxPeriodYear: p.year })} />
      )}
      <InvoiceLinesPreview lines={form.lines} />
      <VatBreakdownWarnings breakdown={breakdown} vatRate={form.vatRate} />
      <Checkbox label="Đủ điều kiện khấu trừ GTGT / Chi phí hợp lệ TNDN" checked={form.isTaxDeductible} onChange={(e) => patchForm({ isTaxDeductible: e.target.checked })} />
      </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>Hủy</Button>
          <Button type="submit" loading={submitting} className="flex-1 md:flex-none">{initialData ? 'Lưu thay đổi' : 'Lưu Hóa đơn'}</Button>
        </div>
      </DrawerFooter>
    </form>
  );
}
