import dayjs from 'dayjs';
import { getPurchaseSettlements, getTaxInvoices } from '@/actions/finance';
import type { PurchaseSettlement, SettlementStatus, TaxInvoice } from '@/types';
import { formatCurrency } from '@/utils';
import type { SettlementListKey } from './debts.constants';

export interface SettlementListRow {
  key: string;
  invoiceId: number;
  invoiceLabel: string;
  invoiceDate: string;
  supplierName: string;
  total: number;
  /** Trạng thái đối chiếu của hóa đơn (danh sách chưa xong) */
  invoiceStatus: SettlementStatus | null;
  /** Vòng đối chiếu (danh sách nháp và đã xong) */
  round: PurchaseSettlement | null;
  detail: string;
}

const fromInvoice = (inv: TaxInvoice): SettlementListRow => ({
  key: `invoice-${inv.id}`,
  invoiceId: inv.id,
  invoiceLabel: `${inv.invoiceSeries}-${inv.invoiceNumber}`,
  invoiceDate: dayjs(inv.invoiceDate).format('DD/MM/YYYY'),
  supplierName: inv.supplierName || inv.partnerName,
  total: inv.totalAmount,
  invoiceStatus: inv.settlementStatus,
  round: null,
  detail: inv.adjustmentReason ? 'Hóa đơn điều chỉnh' : '',
});

const fromRound = (round: PurchaseSettlement): SettlementListRow => ({
  key: `round-${round.id}`,
  invoiceId: round.taxInvoiceId,
  invoiceLabel: `${round.invoiceSeries}-${round.invoiceNumber}`,
  invoiceDate: dayjs(round.invoiceDate).format('DD/MM/YYYY'),
  supplierName: round.supplierName,
  total: round.invoiceTotal,
  invoiceStatus: null,
  round,
  detail: round.isCurrentRound && round.pendingAmount > 0 ? `Còn chờ hàng ${formatCurrency(round.pendingAmount)}` : '',
});

export interface SettlementListParams {
  tab: SettlementListKey;
  search?: string;
  invoiceStatus?: SettlementStatus;
  supplierId?: number;
  offset: number;
  limit: number;
}

export async function loadSettlementRows({ tab, search, invoiceStatus, supplierId, offset, limit }: SettlementListParams) {
  if (tab !== 'open') {
    const data = await getPurchaseSettlements({ status: tab, search, supplierId, offset, limit });
    return { rows: data.items.map(fromRound), total: data.meta?.total ?? data.items.length };
  }
  const load = (settlementStatus: SettlementStatus, from: number, take: number) =>
    getTaxInvoices({ direction: 'input', settlementStatus, search, offset: from, limit: take });
  if (invoiceStatus) {
    const data = await load(invoiceStatus, offset, limit);
    return { rows: data.items.map(fromInvoice), total: data.meta.total };
  }
  // API chỉ lọc một trạng thái mỗi lần: nối "chưa đối chiếu" rồi "còn chờ hàng" thành một danh sách
  const first = await load('unmatched', offset, limit);
  const room = limit - first.items.length;
  const second = await load('in_transit', Math.max(0, offset - first.meta.total), Math.max(room, 1));
  return {
    rows: [...first.items, ...second.items.slice(0, Math.max(room, 0))].map(fromInvoice),
    total: first.meta.total + second.meta.total,
  };
}
