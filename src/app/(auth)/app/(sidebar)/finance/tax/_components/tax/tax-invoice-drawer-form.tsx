'use client';

import React, { useState } from 'react';
import dayjs from 'dayjs';
import { ListChecks, Save } from 'lucide-react';
import { Alert, Checkbox, CurrencyInput, Input } from '@/components';
import {
  Button,
  DateTimeField,
  DrawerBody,
  DrawerFooter,
  Select,
} from '@/components-remake';
import { createTaxInvoice, updateTaxInvoice } from '@/actions';
import { VAT_RATE_MAP, VAT_RATE_OPTIONS } from '@/config/finance';
import type {
  Account,
  ParsedEinvoiceXml,
  TaxInvoice,
  TaxInvoiceDirection,
  TaxInvoiceStatus,
  VatRate,
  WarehouseSupplier,
} from '@/types';
import {
  InvoiceSupplierSelect,
  isOtherDuplicate,
  losesPartner,
  PartnerLostAlert,
  resolveXmlPartner,
  TaxPeriodFields,
  VatBreakdownWarnings,
} from '@/components/finance/tax-invoice';
import {
  fillVatBreakdownRates,
  getMissingInvoiceFields,
  mapParsedInvoiceFields,
  resolveVatBreakdown,
  type VatBreakdownSource,
  showErrorToast,
  showSuccessToast,
} from '@/utils';
import { TAX_DIRECTION_OPTIONS } from './tax.constants';
import { TaxInvoiceAccountFields } from './tax-invoice-account-fields';
import { TaxInvoiceXmlPanel } from './tax-invoice-xml-panel';

interface TaxInvoiceDrawerFormProps {
  invoice: TaxInvoice | null;
  accounts: Account[];
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  /** Mở dòng hàng & ghép mã của hóa đơn đầu vào đang xem */
  onOpenLines: (invoice: TaxInvoice) => void;
}

export function TaxInvoiceDrawerForm({
  invoice,
  accounts,
  onClose,
  onSaved,
  onOpenLines,
}: TaxInvoiceDrawerFormProps) {
  const today = dayjs().format('YYYY-MM-DD');
  const [direction, setDirection] = useState<TaxInvoiceDirection>(invoice?.direction || 'input');
  const [templateCode, setTemplateCode] = useState(invoice?.invoiceTemplateCode || '1');
  const [series, setSeries] = useState(invoice?.invoiceSeries || '');
  const [number, setNumber] = useState(invoice?.invoiceNumber || '');
  const [invoiceDate, setInvoiceDate] = useState(invoice?.invoiceDate?.slice(0, 10) || today);
  const [partnerTaxCode, setPartnerTaxCode] = useState(invoice?.partnerTaxCode || '');
  const [partnerName, setPartnerName] = useState(invoice?.partnerName || '');
  const [partnerAddress, setPartnerAddress] = useState(invoice?.partnerAddress || '');
  const [taxableAmount, setTaxableAmount] = useState<number>(invoice?.taxableAmount ?? 0);
  const [vatRate, setVatRate] = useState<VatRate | ''>(invoice?.vatRate || '8');
  const [vatAmount, setVatAmount] = useState<number>(invoice?.vatAmount ?? 0);
  const [totalAmount, setTotalAmount] = useState<number>(invoice?.totalAmount ?? 0);
  const [vatAccountId, setVatAccountId] = useState<string>(invoice?.vatAccountId ? String(invoice.vatAccountId) : '');
  const [vatReturnIndicator, setVatReturnIndicator] = useState<string>(invoice?.vatReturnIndicator || '');
  const [isTaxDeductible, setIsTaxDeductible] = useState<boolean>(invoice?.isTaxDeductible ?? true);
  const [status, setStatus] = useState<string>(invoice?.status || 'active');
  const [parsedXml, setParsedXml] = useState<ParsedEinvoiceXml | null>(null);
  const [breakdownSource, setBreakdownSource] = useState<VatBreakdownSource | null>(() =>
    invoice
      ? { items: invoice.vatBreakdown, taxableAmount: invoice.taxableAmount, vatAmount: invoice.vatAmount }
      : null,
  );
  const [matchedCustomerId, setMatchedCustomerId] = useState<number | null>(invoice?.customerId ?? null);
  const [matchedSupplierId, setMatchedSupplierId] = useState<number | null>(invoice?.supplierId ?? null);
  const [period, setPeriod] = useState({ month: invoice?.taxPeriodMonth ?? 0, year: invoice?.taxPeriodYear ?? 0 });
  const [saving, setSaving] = useState(false);

  const missingXmlFields = parsedXml
    ? getMissingInvoiceFields({
        series,
        invoiceNumber: number,
        invoiceDate,
        partnerTaxCode,
        partnerName,
        vatRate,
      })
    : [];

  const breakdown = breakdownSource
    ? resolveVatBreakdown(breakdownSource, { vatRate, taxableAmount, vatAmount })
    : null;

  const recalcAmounts = (nextTaxable: number, nextRate: VatRate | '') => {
    if (!nextRate) {
      setTaxableAmount(nextTaxable);
      setTotalAmount(nextTaxable + vatAmount);
      return;
    }
    const pct = VAT_RATE_MAP[nextRate]?.numericRate ?? 0;
    const nextVat = Math.round((nextTaxable * pct) / 100);
    setTaxableAmount(nextTaxable);
    setVatRate(nextRate);
    setVatAmount(nextVat);
    setTotalAmount(nextTaxable + nextVat);
  };

  const handleXmlParsed = (data: ParsedEinvoiceXml) => {
    setParsedXml({ ...data, isDuplicate: isOtherDuplicate(data, invoice) });
    const fields = mapParsedInvoiceFields(data);
    setDirection(data.direction);
    setTemplateCode(data.invoiceTemplateCode || '');
    setSeries(fields.series);
    setNumber(fields.invoiceNumber);
    setInvoiceDate(fields.invoiceDate);
    setPartnerTaxCode(fields.partnerTaxCode);
    setPartnerName(fields.partnerName);
    setPartnerAddress(fields.partnerAddress);
    setVatRate(fields.vatRate);
    setTaxableAmount(data.taxableAmount);
    setVatAmount(data.vatAmount);
    setTotalAmount(data.totalAmount);
    setBreakdownSource({
      items: data.vatBreakdown,
      taxableAmount: data.taxableAmount,
      vatAmount: data.vatAmount,
    });
    const partner = resolveXmlPartner(
      data,
      { direction, partnerTaxCode, customerId: matchedCustomerId, supplierId: matchedSupplierId },
      invoice,
    );
    setMatchedCustomerId(partner.customerId);
    setMatchedSupplierId(partner.supplierId);
  };

  // Chỉ điền tên, MST khi đang trống; số tiền đã sửa tay giữ nguyên
  const selectSupplier = (supplier: WarehouseSupplier | null) => {
    setMatchedSupplierId(supplier?.id ?? null);
    if (!supplier) return;
    setPartnerName((current) => current || supplier.name);
    setPartnerTaxCode((current) => current || supplier.taxCode || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = getMissingInvoiceFields({
      series,
      invoiceNumber: number,
      invoiceDate,
      partnerTaxCode,
      partnerName,
      vatRate,
    });
    if (missing.length > 0 || !vatRate) {
      showErrorToast(`Vui lòng nhập đủ: ${missing.join(', ')}`);
      return;
    }
    const parsedDate = dayjs(invoiceDate);
    setSaving(true);
    try {
      const payload = {
        direction,
        invoiceTemplateCode: templateCode.trim() || null,
        invoiceSeries: series.trim(),
        invoiceNumber: number.trim(),
        invoiceDate,
        partnerTaxCode: partnerTaxCode.trim(),
        partnerName: partnerName.trim(),
        partnerAddress: partnerAddress.trim() || null,
        customerId: matchedCustomerId,
        supplierId: matchedSupplierId,
        taxableAmount,
        vatRate,
        vatAmount,
        totalAmount,
        vatAccountId: vatAccountId ? Number(vatAccountId) : null,
        ...(breakdown ? { vatBreakdown: fillVatBreakdownRates(breakdown.items, vatRate) } : {}),
        vatReturnIndicator: vatReturnIndicator || null,
        isTaxDeductible,
        xmlFileUrl: parsedXml?.xmlFileUrl ?? invoice?.xmlFileUrl ?? null,
        xmlRawMeta: parsedXml?.xmlRawMeta ?? invoice?.xmlRawMeta ?? null,
        ...(parsedXml?.lines?.length ? { lines: parsedXml.lines } : {}),
      };
      if (invoice) {
        // Chỉ gửi kỳ kê khai khi người dùng đổi, để hóa đơn khai trễ không nhảy về kỳ cũ
        const isPeriodChanged = period.month !== invoice.taxPeriodMonth || period.year !== invoice.taxPeriodYear;
        await updateTaxInvoice(invoice.id, {
          ...payload,
          status: status as TaxInvoiceStatus,
          ...(isPeriodChanged ? { taxPeriodMonth: period.month, taxPeriodYear: period.year } : {}),
        });
        showSuccessToast(`Đã cập nhật hóa đơn ${series}-${number}`);
      } else {
        await createTaxInvoice({ ...payload, taxPeriodMonth: parsedDate.month() + 1, taxPeriodYear: parsedDate.year() });
        showSuccessToast(`Đã lưu hóa đơn điện tử ${series}-${number}`);
      }
      await onSaved();
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể lưu hóa đơn thuế GTGT');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          {invoice?.direction === 'input' && (
            <Button variant="outline" icon={<ListChecks size={16} />} onClick={() => onOpenLines(invoice)}>
              Dòng hàng &amp; ghép mã
            </Button>
          )}
          <TaxInvoiceXmlPanel direction={direction} parsedXml={parsedXml} onParsed={handleXmlParsed} />

          {losesPartner({ customerId: matchedCustomerId, supplierId: matchedSupplierId }, invoice) && <PartnerLostAlert />}

          {missingXmlFields.length > 0 && (
            <Alert variant="warning" title="XML thiếu dữ liệu, cần nhập trước khi lưu">
              {missingXmlFields.join(', ')}
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Loại hóa đơn" side value={direction} onChange={(v) => setDirection(v as TaxInvoiceDirection)} options={TAX_DIRECTION_OPTIONS} />
            <DateTimeField label="Ngày hóa đơn" value={invoiceDate} onChange={setInvoiceDate} />
            <Input label="Mẫu số" value={templateCode} onChange={(e) => setTemplateCode(e.target.value)} fullWidth />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Ký hiệu" placeholder="C26TAA" value={series} onChange={(e) => setSeries(e.target.value)} fullWidth />
              <Input label="Số hóa đơn" placeholder="0000123" value={number} onChange={(e) => setNumber(e.target.value)} fullWidth />
            </div>
            <Input label="Mã số thuế đối tác" placeholder="010xxxxxxx" value={partnerTaxCode} onChange={(e) => setPartnerTaxCode(e.target.value)} fullWidth />
            <Input label="Tên công ty / đối tác" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} fullWidth />
            {direction === 'input' && (
              <InvoiceSupplierSelect value={matchedSupplierId} currentName={invoice?.supplierName} onChange={selectSupplier} />
            )}
          </div>

          <Input label="Địa chỉ trên hóa đơn" value={partnerAddress} onChange={(e) => setPartnerAddress(e.target.value)} fullWidth />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CurrencyInput label="Tiền chưa thuế" value={taxableAmount} onChange={(val) => recalcAmounts(val, vatRate)} fullWidth />
            <Select label="Thuế suất" side value={vatRate} placeholder="Chọn thuế suất" onChange={(v) => (vatRate || !parsedXml ? recalcAmounts(taxableAmount, v as VatRate) : setVatRate(v as VatRate))} options={VAT_RATE_OPTIONS} />
            <CurrencyInput label="Tiền thuế GTGT" value={vatAmount} onChange={(val) => { setVatAmount(val); setTotalAmount(taxableAmount + val); }} fullWidth />
            <CurrencyInput label="Tổng thanh toán" value={totalAmount} onChange={setTotalAmount} fullWidth />
          </div>

          <TaxInvoiceAccountFields
            accounts={accounts}
            vatAccountId={vatAccountId}
            onVatAccountChange={setVatAccountId}
            indicator={vatReturnIndicator}
            onIndicatorChange={setVatReturnIndicator}
            status={status}
            onStatusChange={invoice ? setStatus : undefined}
          />

          {invoice && <TaxPeriodFields month={period.month} year={period.year} onChange={setPeriod} />}

          <VatBreakdownWarnings breakdown={breakdown} vatRate={vatRate} />

          <Checkbox label="Hóa đơn hợp lệ & đủ điều kiện khấu trừ thuế GTGT / tính chi phí TNDN" checked={isTaxDeductible} onChange={(e) => setIsTaxDeductible(e.target.checked)} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>Hủy</Button>
          <Button type="submit" loading={saving} icon={<Save size={16} />} className="flex-1 md:flex-none">
            {invoice ? 'Lưu cập nhật' : 'Lưu Hóa đơn'}
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}
