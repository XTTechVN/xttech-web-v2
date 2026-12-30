// Đọc ô số lượng trong file nhập phiếu kho. Không đoán, không điền hộ: ô nào không chắc là số dương thì trả lý do để báo người dùng.

const GROUPED_VI = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/; // 1.500 | 1.500,5
const GROUPED_EN = /^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/; // 1,500 | 1,500.5
const GROUPED_SPACE = /^[1-9]\d{0,2}( \d{3})+([.,]\d+)?$/; // 1 500
const PLAIN = /^\d+([.,]\d+)?$/; // 12 | 0,5 | 0.125

function readNumber(text: string, commaDecimal = false): number {
  if (GROUPED_VI.test(text)) return Number(text.replace(/\./g, '').replace(',', '.'));
  if (!commaDecimal && GROUPED_EN.test(text)) return Number(text.replace(/,/g, ''));
  if (GROUPED_SPACE.test(text)) return Number(text.replace(/ /g, '').replace(',', '.'));
  if (PLAIN.test(text)) return Number(text.replace(',', '.'));
  return Number.NaN;
}

interface QuantityOptions {
  /** Nhận số 0 (đếm kho còn 0) */
  allowZero?: boolean;
  /** Dấu phẩy luôn là phần lẻ, khớp cách màn hình hiển thị số tồn ("12,375" là 12.375) */
  commaDecimal?: boolean;
}

const cleanCell = (raw: string | number | undefined) =>
  String(raw ?? '')
    .replace(/\u00a0/g, ' ')
    .trim();

export function parseQuantityCell(
  raw: string | number | undefined,
  { allowZero = false, commaDecimal = false }: QuantityOptions = {},
): { quantity: number } | { error: string } {
  const text = cleanCell(raw);
  if (!text) return { error: 'chưa nhập số lượng' };
  const negative = typeof raw !== 'number' && text.startsWith('-');
  const value = typeof raw === 'number' ? raw : readNumber(negative ? text.slice(1).trim() : text, commaDecimal);
  if (!Number.isFinite(value)) return { error: `số lượng "${text}" không phải là số` };
  if (allowZero) {
    if (negative || value < 0) return { error: `số lượng không được âm (đang là ${text})` };
  } else if (negative || value <= 0) return { error: `số lượng phải lớn hơn 0 (đang là ${text})` };
  return { quantity: value };
}

/** Đơn giá VND nguyên, không âm; ô trống là không khai (null) */
export function parseUnitPriceCell(raw: string | number | undefined): { price: number | null } | { error: string } {
  const text = cleanCell(raw);
  if (!text) return { price: null };
  const value = typeof raw === 'number' ? raw : readNumber(text);
  if (!Number.isSafeInteger(value) || value < 0) return { error: `đơn giá "${text}" phải là số nguyên đồng, không âm` };
  return { price: value };
}
