import type { ParsedEinvoiceXml, TaxInvoice, TaxInvoiceDirection, VatRate } from '@/types';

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
  vatRate: VatRate;
  vatAmount: number;
  totalAmount: number;
  isTaxDeductible: boolean;
  xmlFileUrl: string | null;
  xmlRawMeta: Record<string, unknown> | null;
  isDuplicateXml: boolean;
}

export function createInitialTaxInvoiceState(params: {
  initialData?: TaxInvoice | null;
  prefillXml?: ParsedEinvoiceXml | null;
  defaultDirection: TaxInvoiceDirection;
  today: string;
}): TaxInvoiceFormState {
  const { initialData, prefillXml, defaultDirection, today } = params;
  return {
    direction: initialData?.direction || prefillXml?.direction || defaultDirection,
    templateCode: initialData?.invoiceTemplateCode || prefillXml?.invoiceTemplateCode || '1',
    series: initialData?.invoiceSeries || prefillXml?.invoiceSeries || '',
    invoiceNumber: initialData?.invoiceNumber || prefillXml?.invoiceNumber || '',
    invoiceDate: initialData?.invoiceDate || prefillXml?.invoiceDate || today,
    partnerTaxCode:
      initialData?.partnerTaxCode ||
      prefillXml?.partnerTaxCode ||
      prefillXml?.xmlRawMeta?.sellerTaxCode ||
      '',
    partnerName:
      initialData?.partnerName ||
      prefillXml?.partnerName ||
      prefillXml?.xmlRawMeta?.sellerName ||
      '',
    partnerAddress:
      initialData?.partnerAddress ||
      prefillXml?.partnerAddress ||
      prefillXml?.xmlRawMeta?.sellerAddress ||
      '',
    customerId: initialData?.customerId ?? prefillXml?.suggestedCustomerId ?? null,
    supplierId: initialData?.supplierId ?? prefillXml?.suggestedSupplierId ?? null,
    taxableAmount: initialData?.taxableAmount ?? prefillXml?.taxableAmount ?? 0,
    vatRate: initialData?.vatRate || prefillXml?.vatRate || '10',
    vatAmount: initialData?.vatAmount ?? prefillXml?.vatAmount ?? 0,
    totalAmount: initialData?.totalAmount ?? prefillXml?.totalAmount ?? 0,
    isTaxDeductible: initialData?.isTaxDeductible ?? true,
    xmlFileUrl: initialData?.xmlFileUrl || prefillXml?.xmlFileUrl || null,
    xmlRawMeta: initialData?.xmlRawMeta ?? prefillXml?.xmlRawMeta ?? null,
    isDuplicateXml: Boolean(prefillXml?.isDuplicate),
  };
}
