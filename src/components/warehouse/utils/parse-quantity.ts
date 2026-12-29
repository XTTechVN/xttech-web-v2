// Đọc ô số lượng trong file nhập phiếu kho. Không đoán, không điền hộ: ô nào không chắc là số dương thì trả lý do để báo người dùng.

const GROUPED_VI = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/; // 1.500 | 1.500,5
const GROUPED_EN = /^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/; // 1,500 | 1,500.5
const GROUPED_SPACE = /^[1-9]\d{0,2}( \d{3})+([.,]\d+)?$/; // 1 500
const PLAIN = /^\d+([.,]\d+)?$/; // 12 | 0,5 | 0.125

function readNumber(text: string): number {
  if (GROUPED_VI.test(text)) return Number(text.replace(/\./g, '').replace(',', '.'));
  if (GROUPED_EN.test(text)) return Number(text.replace(/,/g, ''));
  if (GROUPED_SPACE.test(text)) return Number(text.replace(/ /g, '').replace(',', '.'));
  if (PLAIN.test(text)) return Number(text.replace(',', '.'));
  return Number.NaN;
}

export function parseQuantityCell(raw: string | number | undefined): { quantity: number } | { error: string } {
  const text = String(raw ?? '')
    .replace(/\u00a0/g, ' ')
    .trim();
  if (!text) return { error: 'chưa nhập số lượng' };
  const negative = typeof raw !== 'number' && text.startsWith('-');
  const value = typeof raw === 'number' ? raw : readNumber(negative ? text.slice(1).trim() : text);
  if (!Number.isFinite(value)) return { error: `số lượng "${text}" không phải là số` };
  if (negative || value <= 0) return { error: `số lượng phải lớn hơn 0 (đang là ${text})` };
  return { quantity: value };
}
