import type {
  ParsedEinvoiceXml,
  TaxInvoice,
  TaxInvoiceDirection,
  TaxInvoiceLineInput,
  VatRate,
} from '@/types';
import { mapParsedInvoiceFields, type VatBreakdownSource } from '@/utils/einvoice-xml';

export interface TaxInvoiceFormState {
  direction: TaxInvoiceDirection;
  templateCode: string;
  series: string;
  invoiceNumber: string;
  invoiceDate: string;
  partnerTaxCode: string;
  partnerName: string;
  partnerAddress: string;
  customerId: number | null;
  supplierId: number | null;
  taxableAmount: number;
  /** '' khi XML không xác định được thuế suất */
  vatRate: VatRate | '';
  vatAmount: number;
  totalAmount: number;
  isTaxDeductible: boolean;
  xmlFileUrl: string | null;
  xmlRawMeta: Record<string, unknown> | null;
  isDuplicateXml: boolean;
  /** null khi nhập tay hóa đơn mới */
  breakdownSource: VatBreakdownSource | null;
  xmlWarnings: string[] | null;
  /** Dòng hàng đọc từ XML; null thì không gửi, máy chủ giữ nguyên dòng đã lưu */
  lines: TaxInvoiceLineInput[] | null;
  /** Kỳ kê khai đã lưu (chỉ khi sửa); hóa đơn mới tính theo ngày hóa đơn lúc lưu */
  taxPeriodMonth: number;
  taxPeriodYear: number;
}

/** Ghi đè form bằng dữ liệu XML: trường tệp không có thì để trống */
export function buildXmlFormPatch(parsed: ParsedEinvoiceXml): Partial<TaxInvoiceFormState> {
  return {
    ...mapParsedInvoiceFields(parsed),
    direction: parsed.direction,
    templateCode: parsed.invoiceTemplateCode || '',
    customerId: parsed.suggestedCustomerId,
    supplierId: parsed.suggestedSupplierId,
    taxableAmount: parsed.taxableAmount,
    vatAmount: parsed.vatAmount,
    totalAmount: parsed.totalAmount,
    xmlFileUrl: parsed.xmlFileUrl,
    xmlRawMeta: parsed.xmlRawMeta,
    isDuplicateXml: parsed.isDuplicate,
    breakdownSource: {
      items: parsed.vatBreakdown,
      taxableAmount: parsed.taxableAmount,
      vatAmount: parsed.vatAmount,
    },
    xmlWarnings: parsed.warnings,
    lines: parsed.lines,
  };
}

const sameText = (a: string, b: string | null) => a.trim() !== '' && a.trim() === (b ?? '').trim();

interface PartnerSource {
  direction: TaxInvoiceDirection;
  partnerTaxCode: string;
  customerId?: number | null;
  supplierId?: number | null;
}

/** Đối tác sau khi tải XML: ưu tiên gợi ý của máy chủ, không có thì giữ đối tác đang chọn hoặc đã lưu nếu cùng MST */
export function resolveXmlPartner(
  parsed: ParsedEinvoiceXml,
  current: PartnerSource,
  editing?: TaxInvoice | null,
): { customerId: number | null; supplierId: number | null } {
  const { partnerTaxCode } = mapParsedInvoiceFields(parsed);
  const kept = [current, editing].filter(
    (source) => source?.direction === parsed.direction && sameText(partnerTaxCode, source.partnerTaxCode),
  );
  const pick = (key: 'customerId' | 'supplierId') => kept.find((source) => source?.[key])?.[key] ?? null;
  return {
    customerId: parsed.suggestedCustomerId ?? pick('customerId'),
    supplierId: parsed.suggestedSupplierId ?? pick('supplierId'),
  };
}

/** Trùng với hóa đơn khác; XML của chính hóa đơn đang sửa không tính là trùng */
export function isOtherDuplicate(parsed: ParsedEinvoiceXml, editing?: TaxInvoice | null): boolean {
  const { series, invoiceNumber, partnerTaxCode } = mapParsedInvoiceFields(parsed);
  const isSelf =
    !!editing &&
    editing.direction === parsed.direction &&
    sameText(editing.invoiceSeries, series) &&
    sameText(editing.invoiceNumber, invoiceNumber) &&
    sameText(editing.partnerTaxCode, partnerTaxCode);
  return parsed.isDuplicate && !isSelf;
}

/** Tải XML khi form đã có dữ liệu */
export function applyXmlToForm(
  form: TaxInvoiceFormState,
  parsed: ParsedEinvoiceXml,
  editing?: TaxInvoice | null,
): TaxInvoiceFormState {
  return {
    ...form,
    ...buildXmlFormPatch(parsed),
    ...resolveXmlPartner(parsed, form, editing),
    isDuplicateXml: isOtherDuplicate(parsed, editing),
  };
}

/** Đối tác đang gắn trên hóa đơn sẽ mất khi lưu, vì XML ghi người khác và chưa chọn lại */
export const losesPartner = (
  form: { supplierId: number | null; customerId: number | null },
  editing?: TaxInvoice | null,
) => !!editing && !!(editing.supplierId ?? editing.customerId) && !form.supplierId && !form.customerId;

export function createInitialTaxInvoiceState(params: {
  initialData?: TaxInvoice | null;
  prefillXml?: ParsedEinvoiceXml | null;
  defaultDirection: TaxInvoiceDirection;
  today: string;
}): TaxInvoiceFormState {
  const { initialData, prefillXml, defaultDirection, today } = params;
  const manual: TaxInvoiceFormState = {
    direction: initialData?.direction || defaultDirection,
    templateCode: initialData?.invoiceTemplateCode || '1',
    series: initialData?.invoiceSeries || '',
    invoiceNumber: initialData?.invoiceNumber || '',
    invoiceDate: initialData?.invoiceDate || today,
    partnerTaxCode: initialData?.partnerTaxCode || '',
    partnerName: initialData?.partnerName || '',
    partnerAddress: initialData?.partnerAddress || '',
    customerId: initialData?.customerId ?? null,
    supplierId: initialData?.supplierId ?? null,
    taxableAmount: initialData?.taxableAmount ?? 0,
    vatRate: initialData?.vatRate || '10',
    vatAmount: initialData?.vatAmount ?? 0,
    totalAmount: initialData?.totalAmount ?? 0,
    isTaxDeductible: initialData?.isTaxDeductible ?? true,
    xmlFileUrl: initialData?.xmlFileUrl || null,
    xmlRawMeta: initialData?.xmlRawMeta ?? null,
    isDuplicateXml: false,
    breakdownSource: initialData
      ? {
          items: initialData.vatBreakdown,
          taxableAmount: initialData.taxableAmount,
          vatAmount: initialData.vatAmount,
        }
      : null,
    xmlWarnings: null,
    lines: null,
    taxPeriodMonth: initialData?.taxPeriodMonth ?? 0,
    taxPeriodYear: initialData?.taxPeriodYear ?? 0,
  };
  return !initialData && prefillXml ? { ...manual, ...buildXmlFormPatch(prefillXml) } : manual;
}
