import type {
  AdjustmentReason,
  ParsedEinvoiceXml,
  TaxInvoice,
  TaxInvoiceDirection,
  TaxInvoiceStatus,
  XmlInvoiceRelation,
} from '@/types';

export interface AdjustmentLink {
  isAdjustment: boolean;
  relatedInvoiceId: number | null;
  reason: AdjustmentReason;
}

/** Gợi ý từ XML; hóa đơn đã gắn gốc thì giữ nguyên (không đổi được gốc) */
export function linkFromXml(current: AdjustmentLink, parsed: ParsedEinvoiceXml, editing?: TaxInvoice | null): AdjustmentLink {
  // XML không ghi liên kết thì giữ lựa chọn của người dùng
  if (editing?.relatedInvoiceId || !parsed.relationType) return current;
  const isAdjustment = parsed.relationType === 'adjust';
  return { ...current, isAdjustment, relatedInvoiceId: isAdjustment ? parsed.suggestedRelatedInvoiceId : null };
}

interface LinkPartner {
  partnerTaxCode: string;
  supplierId: number | null;
}

/** Đổi MST hoặc NCC thì bỏ gốc đã chọn; liên kết đã lưu bị khóa nên giữ nguyên */
export function dropStaleOriginal(
  link: AdjustmentLink,
  before: LinkPartner,
  after: LinkPartner,
  editing?: TaxInvoice | null,
): AdjustmentLink {
  const same = before.partnerTaxCode.trim() === after.partnerTaxCode.trim() && before.supplierId === after.supplierId;
  return same || editing?.relatedInvoiceId ? link : { ...link, relatedInvoiceId: null };
}

export function initialAdjustmentLink(invoice?: TaxInvoice | null, prefill?: ParsedEinvoiceXml | null): AdjustmentLink {
  const link: AdjustmentLink = {
    isAdjustment: Boolean(invoice?.adjustmentReason),
    relatedInvoiceId: invoice?.relatedInvoiceId ?? null,
    reason: invoice?.adjustmentReason ?? 'price_tax',
  };
  return !invoice && prefill ? linkFromXml(link, prefill) : link;
}

/** Chỉ hóa đơn đầu vào mới là hóa đơn điều chỉnh có liên kết */
export const isAdjusting = (link: AdjustmentLink, direction: TaxInvoiceDirection) =>
  direction === 'input' && link.isAdjustment;

export const adjustmentError = (link: AdjustmentLink, direction: TaxInvoiceDirection): string | null =>
  isAdjusting(link, direction) && !link.relatedInvoiceId
    ? 'Hãy chọn hóa đơn gốc. Chưa có thì nhập hóa đơn gốc trước.'
    : null;

interface LinkPayload {
  status?: TaxInvoiceStatus;
  relatedInvoiceId?: number | null;
  adjustmentReason?: AdjustmentReason | null;
}

/** Sửa hóa đơn thường: không gửi gì, máy chủ giữ nguyên */
export function adjustmentPayload(link: AdjustmentLink, direction: TaxInvoiceDirection, isNew: boolean): LinkPayload {
  if (isAdjusting(link, direction)) {
    return { status: 'adjusted', relatedInvoiceId: link.relatedInvoiceId, adjustmentReason: link.reason };
  }
  return isNew ? { status: 'active', relatedInvoiceId: null, adjustmentReason: null } : {};
}

export function readXmlRelation(meta: Record<string, unknown> | null): XmlInvoiceRelation | null {
  return (meta?.invoiceRelation as XmlInvoiceRelation | null | undefined) ?? null;
}

export function replacedNoticeText(relation: XmlInvoiceRelation): string {
  const label = [relation.series, relation.number].filter(Boolean).join('-') || 'trước đó';
  return `Hóa đơn này thay thế hóa đơn ${label}. Hãy đổi hóa đơn ${label} sang trạng thái Bị thay thế trước, rồi lưu lại. Nếu hóa đơn đó đã ghi sổ thì nhờ kế toán xử lý.`;
}

/** Kỳ kê khai của hóa đơn điều chỉnh mới: mặc định tháng hiện tại */
export const currentTaxPeriod = () => {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
};
