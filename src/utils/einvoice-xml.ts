import type {
  ParsedEinvoiceXml,
  ParsedVatBreakdownItem,
  VatBreakdownItem,
  VatRate,
} from '@/types';

/** Các trường bắt buộc khi lưu hóa đơn; chuỗi rỗng = chưa có, không tự điền giá trị thay thế */
export interface InvoiceRequiredFields {
  series: string;
  invoiceNumber: string;
  invoiceDate: string;
  partnerTaxCode: string;
  partnerName: string;
  vatRate: VatRate | '';
}

export interface ParsedInvoiceFields extends InvoiceRequiredFields {
  partnerAddress: string;
}

const REQUIRED_FIELD_LABELS: Record<keyof InvoiceRequiredFields, string> = {
  series: 'Ký hiệu hóa đơn',
  invoiceNumber: 'Số hóa đơn',
  invoiceDate: 'Ngày hóa đơn',
  partnerTaxCode: 'Mã số thuế đối tác',
  partnerName: 'Tên đối tác',
  vatRate: 'Thuế suất',
};

export function getMissingInvoiceFields(fields: InvoiceRequiredFields): string[] {
  return (Object.keys(REQUIRED_FIELD_LABELS) as Array<keyof InvoiceRequiredFields>)
    .filter((key) => !fields[key].trim())
    .map((key) => REQUIRED_FIELD_LABELS[key]);
}

/** Phần đọc được từ XML; đối tác là bên bán với hóa đơn đầu vào, bên mua với hóa đơn đầu ra */
export function mapParsedInvoiceFields(parsed: ParsedEinvoiceXml): ParsedInvoiceFields {
  const meta = parsed.xmlRawMeta;
  const isInput = parsed.direction === 'input';
  const hasUnknownRate = parsed.vatBreakdown.some((item) => !item.vatRate);
  return {
    series: parsed.invoiceSeries,
    invoiceNumber: parsed.invoiceNumber,
    invoiceDate: parsed.invoiceDate?.slice(0, 10) ?? '',
    partnerTaxCode:
      parsed.partnerTaxCode || (isInput ? meta?.sellerTaxCode : meta?.buyerTaxCode) || '',
    partnerName: parsed.partnerName || (isInput ? meta?.sellerName : meta?.buyerName) || '',
    partnerAddress:
      parsed.partnerAddress || (isInput ? meta?.sellerAddress : meta?.buyerAddress) || '',
    vatRate: hasUnknownRate ? '' : (parsed.vatRate ?? ''),
  };
}

/** Lệch làm tròn cho phép (đồng), bằng dung sai của backend khi đọc XML và ghi sổ */
const ROUNDING_TOLERANCE = 5;

/** Bảng kê thuế suất gốc (XML hoặc hóa đơn đã lưu) cùng số tiền đầu hóa đơn tại thời điểm đó */
export interface VatBreakdownSource {
  items: ParsedVatBreakdownItem[];
  taxableAmount: number;
  vatAmount: number;
}

export interface ResolvedVatBreakdown {
  items: ParsedVatBreakdownItem[];
  /** Số dòng của bảng kê nhiều dòng bị bỏ vì người dùng đã sửa số tiền */
  droppedCount: number;
  /** Dòng gốc không đọc được thuế suất, sẽ nhận thuế suất đầu hóa đơn */
  unknownCount: number;
  unknownTaxableAmount: number;
}

/**
 * Bảng kê sẽ gửi khi lưu. Một dòng: luôn theo đầu hóa đơn (bỏ chỉ tiêu tờ khai cũ nếu đổi thuế suất).
 * Nhiều dòng: giữ nguyên khi số tiền không đổi (cho phép lệch làm tròn), đã sửa thì bỏ để tờ khai lấy theo đầu hóa đơn.
 */
export function resolveVatBreakdown(
  source: VatBreakdownSource,
  header: { vatRate: VatRate | ''; taxableAmount: number; vatAmount: number },
): ResolvedVatBreakdown {
  const { items } = source;
  const unknown = items.filter((item) => !item.vatRate);
  if (items.length === 1) {
    const [item] = items;
    const vatRate = header.vatRate || null;
    return {
      items: [
        {
          ...item,
          vatRate,
          taxableAmount: header.taxableAmount,
          vatAmount: header.vatAmount,
          totalAmount: header.taxableAmount + header.vatAmount,
          vatReturnIndicator: item.vatRate === vatRate ? item.vatReturnIndicator : null,
        },
      ],
      droppedCount: 0,
      unknownCount: unknown.length,
      unknownTaxableAmount: unknown.length ? header.taxableAmount : 0,
    };
  }
  const isAmountChanged =
    Math.abs(header.taxableAmount - source.taxableAmount) > ROUNDING_TOLERANCE ||
    Math.abs(header.vatAmount - source.vatAmount) > ROUNDING_TOLERANCE;
  if (isAmountChanged) {
    return { items: [], droppedCount: items.length, unknownCount: 0, unknownTaxableAmount: 0 };
  }
  return {
    items,
    droppedCount: 0,
    unknownCount: unknown.length,
    unknownTaxableAmount: unknown.reduce((sum, item) => sum + item.taxableAmount, 0),
  };
}

/** Dòng chưa rõ thuế suất nhận thuế suất người dùng đã chọn */
export function fillVatBreakdownRates(
  items: ParsedVatBreakdownItem[],
  fallbackRate: VatRate,
): VatBreakdownItem[] {
  return items.map((item) => ({ ...item, vatRate: item.vatRate ?? fallbackRate }));
}
