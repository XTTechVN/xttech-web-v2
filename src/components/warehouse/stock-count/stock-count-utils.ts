// Phép tính thuần của cân kho, dùng chung cho drawer một mặt hàng và màn hàng loạt.
import type { StockCountCreatePayload, StockCountResponse, WarehouseItem } from '@/types';
import { parseQuantityCell, parseUnitPriceCell } from '../utils/parse-quantity';

export const MAX_STOCK_COUNT_LINES = 500;
export const REASON_MIN_LENGTH = 3;
export const REASON_MAX_LENGTH = 500;
export const LINE_NOTE_MAX_LENGTH = 255;
export const NO_LEDGER_HINT = 'Chưa nhập xuất, không gửi kế toán';

export interface StockCountDraft {
  counted: string;
  /** Tồn hệ thống chụp lúc người dùng nhập số đếm */
  expected: number;
  /** null: chưa gõ, đang dùng giá gợi ý */
  price: string | null;
  note: string;
}

export interface PriceRule {
  visible: boolean;
  required: boolean;
  /** Giá vốn gợi ý ở placeholder; để trống ô giá thì máy chủ tự dùng giá vốn */
  suggested: number | null;
  /** Giá nhập ở dòng này được chốt luôn cho số tồn cũ chưa có giá */
  coversOldStock: boolean;
}

export interface StockCountLine {
  item: WarehouseItem;
  draft: StockCountDraft | undefined;
  /** Tồn đã đổi sau khi đếm: số đã nhập bị bỏ, phải đếm lại */
  stale: boolean;
  countedStock: number | null;
  diff: number | null;
  priceRule: PriceRule | null;
  priceText: string;
  unitPrice: number | null;
  countError: string | null;
  priceError: string | null;
}

export type ChangedStockCountLine = StockCountLine & { draft: StockCountDraft; countedStock: number; diff: number };

export const roundQty = (n: number) => Math.round(n * 1000) / 1000;

export function parseCountedCell(raw: string | number | undefined): { quantity: number } | { error: string } {
  const parsed = parseQuantityCell(raw, { allowZero: true, commaDecimal: true });
  if ('error' in parsed) return parsed;
  const rounded = roundQty(parsed.quantity);
  if (Math.abs(parsed.quantity - rounded) > 1e-9) return { error: 'số lượng chỉ được tối đa 3 số lẻ' };
  return { quantity: rounded };
}

export function getPriceRule(item: WarehouseItem, diff: number, expected: number): PriceRule {
  const noCost = !(item.costPrice > 0);
  const noOpeningCost = item.openingUnitCost == null;
  const required = diff !== 0 && noCost && (diff > 0 || noOpeningCost);
  // Mặt hàng chưa nhập xuất: máy chủ lập phiếu khai tồn đầu, hàng tăng được nhập giá
  const openingIncrease = item.openingBalanceAllowed && diff > 0;
  return {
    visible: required || openingIncrease,
    required,
    suggested: openingIncrease && !noCost ? item.costPrice : null,
    coversOldStock: required && noOpeningCost && expected > 0,
  };
}

export function evaluateStockCountLine(item: WarehouseItem, draft: StockCountDraft | undefined): StockCountLine {
  const line: StockCountLine = {
    item,
    draft,
    stale: false,
    countedStock: null,
    diff: null,
    priceRule: null,
    priceText: '',
    unitPrice: null,
    countError: null,
    priceError: null,
  };
  if (!draft || !draft.counted.trim()) return line;
  if (roundQty(draft.expected) !== roundQty(item.currentStock)) return { ...line, stale: true };

  const parsed = parseCountedCell(draft.counted);
  if ('error' in parsed) return { ...line, countError: parsed.error };
  line.countedStock = parsed.quantity;
  line.diff = roundQty(parsed.quantity - draft.expected);
  if (line.diff === 0) return line;

  const rule = getPriceRule(item, line.diff, draft.expected);
  line.priceRule = rule;
  if (!rule.visible) return line;
  // Không điền sẵn giá gợi ý vào ô: bấm vào rồi gõ sẽ nối thêm số. Gợi ý chỉ hiện ở placeholder.
  line.priceText = draft.price ?? '';
  if (draft.price != null) {
    const price = parseUnitPriceCell(draft.price);
    if ('error' in price) line.priceError = price.error;
    // Hàng đã có giá vốn thì máy chủ thay 0 bằng giá vốn, nên chỉ nhận 0 khi chưa có giá
    else if (price.price === 0 && !rule.required) line.priceError = 'đơn giá phải lớn hơn 0';
    else line.unitPrice = price.price;
  }
  if (rule.required && line.unitPrice == null && !line.priceError) line.priceError = 'bắt buộc nhập đơn giá';
  return line;
}

export const isChangedLine = (line: StockCountLine): line is ChangedStockCountLine =>
  !!line.draft && line.countedStock != null && line.diff != null && line.diff !== 0;

export const getLineProblem = (line: StockCountLine): string | null =>
  line.stale ? 'tồn đã đổi, đếm lại hoặc bỏ số đã đếm' : (line.countError ?? line.priceError);

/** Gộp thay đổi của một ô vào dòng đang nhập; chỉ khi nhập số đếm mới chụp lại tồn hệ thống */
export function patchStockCountDraft(
  previous: StockCountDraft | undefined,
  item: WarehouseItem,
  patch: Partial<Pick<StockCountDraft, 'counted' | 'price' | 'note'>>,
): StockCountDraft {
  const base: StockCountDraft = previous ?? { counted: '', expected: item.currentStock, price: null, note: '' };
  return { ...base, ...patch, expected: patch.counted !== undefined ? item.currentStock : base.expected };
}

/** Chỉ gửi dòng khác tồn */
export function buildStockCountPayload(reason: string, lines: StockCountLine[]): StockCountCreatePayload {
  return {
    reason: reason.trim(),
    lines: lines.filter(isChangedLine).map((line) => ({
      itemId: line.item.id,
      expectedStock: line.draft.expected,
      countedStock: line.countedStock,
      unitPrice: line.unitPrice,
      note: line.draft.note.trim() || null,
    })),
  };
}

/** Câu báo phiếu nào kế toán phải xử lý; null khi không phiếu nào sang kế toán */
export function getAccountingNotice({ applied, receipts }: StockCountResponse): string | null {
  const codes = receipts.filter((r) => r.receiptReason === 'adjustment' && r.totalAmount > 0).map((r) => r.code);
  if (!codes.length) return null;
  return `Phiếu ${codes.join(', ')} ${applied ? 'đã vào hàng chờ kế toán' : 'sẽ vào hàng chờ kế toán sau khi duyệt'}`;
}
