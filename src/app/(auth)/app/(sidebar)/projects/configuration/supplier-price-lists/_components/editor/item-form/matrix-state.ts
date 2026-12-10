import type { SupplierPriceTier } from '@/types';

// Trạng thái cục bộ của lưới giá: ngưỡng X (cột), ngưỡng Y (hàng) và giá từng ô, đều là chuỗi để gõ dở được.
// '' ở ngưỡng = "trở lên" (null); '' ở ô giá = "báo giá riêng" (null). Ô giá khoản phát sinh được âm (giảm trừ)

export interface MatrixState {
  xs: string[];
  ys: string[];
  cells: Record<string, string>;
}

export const cellKey = (i: number, j: number) => `${i}:${j}`;

const str = (v: number | null) => (v === null ? '' : String(v));
/** Chuỗi trong lưới → số; rỗng hoặc '-' một mình (đang gõ số âm) đọc thành null, không thành 0 */
const num = (s: string): number | null => {
  const text = s.trim();
  if (text === '' || text === '-') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
};

/**
 * Chuỗi gõ / dán vào lưới → chỉ còn chữ số, thêm dấu '-' ở đầu nếu được âm. Không dùng `onlyDigits` (`utils/currency.ts`)
 * vì nó bỏ dấu âm. Ngưỡng trục luôn dương: gọi với `allowNegative = false`.
 */
export const sanitizeMatrixInput = (raw: string, allowNegative: boolean): string => {
  const digits = raw.replace(/\D/g, '');
  return allowNegative && raw.trim().startsWith('-') ? `-${digits}` : digits;
};

/** Ngưỡng tăng dần, "trở lên" (rỗng) đứng cuối */
const sortedUnique = (values: (number | null)[]): string[] => {
  const nums = Array.from(new Set(values.filter((v): v is number => v !== null))).sort((a, b) => a - b);
  const list = nums.map(String);
  return values.includes(null) || list.length === 0 ? [...list, ''] : list;
};

export function matrixFromTiers(tiers: SupplierPriceTier[]): MatrixState {
  const xs = sortedUnique(tiers.map((t) => t.xMax));
  const ys = sortedUnique(tiers.map((t) => t.yMax));
  const cells: Record<string, string> = {};
  for (const t of tiers) {
    const i = xs.indexOf(str(t.xMax));
    const j = ys.indexOf(str(t.yMax));
    if (i >= 0 && j >= 0) cells[cellKey(i, j)] = str(t.price);
  }
  return { xs, ys, cells };
}

export function matrixToTiers(state: MatrixState, variantKey: string | null): SupplierPriceTier[] {
  const tiers: SupplierPriceTier[] = [];
  state.xs.forEach((x, i) =>
    state.ys.forEach((y, j) => {
      tiers.push({ variantKey, xMax: num(x), yMax: num(y), price: num(state.cells[cellKey(i, j)] ?? '') });
    }),
  );
  return tiers;
}

export interface ThresholdRange {
  /** Khoảng dễ đọc: "≤ 800", "801 – 900", "> 900", hoặc "Tất cả" khi chỉ có một ngưỡng "trở lên" */
  text: string;
  /** Ngưỡng liền dưới (null = ngưỡng nhỏ nhất / không có ngưỡng nào) */
  lower: number | null;
  /** Ngưỡng "trở lên" (rỗng, null) */
  open: boolean;
  /** Trùng ngưỡng khác */
  duplicate: boolean;
}

/**
 * Khoảng của một ngưỡng trong danh sách ngưỡng của trục (ngưỡng trên gồm chính nó; đơn vị mm ghi ở ô góc).
 * Tính theo giá trị (không theo thứ tự đang gõ), nên đang gõ một ngưỡng thì cận dưới của ngưỡng kế tiếp đổi theo.
 */
export function thresholdRange(list: string[], index: number): ThresholdRange {
  const nums = list.filter((v) => v !== '').map(Number);
  const raw = list[index] ?? '';
  if (raw === '') {
    const lower = nums.length === 0 ? null : Math.max(...nums);
    return { text: lower === null ? 'Tất cả' : `> ${lower}`, lower, open: true, duplicate: list.filter((v) => v === '').length > 1 };
  }
  const value = Number(raw);
  const below = nums.filter((n) => n < value);
  const lower = below.length === 0 ? null : Math.max(...below);
  return {
    text: lower === null ? `≤ ${value}` : `${lower + 1} – ${value}`,
    lower,
    open: false,
    duplicate: nums.filter((n) => n === value).length > 1,
  };
}

/** Cột (trục X) hoặc hàng (trục Y) đã có ô giá được nhập: xóa ngưỡng đó cần hỏi lại */
export function lineHasPrice(state: MatrixState, axis: 'x' | 'y', index: number): boolean {
  const cells = axis === 'x' ? state.ys.map((_, j) => state.cells[cellKey(index, j)]) : state.xs.map((_, i) => state.cells[cellKey(i, index)]);
  return cells.some((c) => (c ?? '').trim() !== '');
}

export function removeColumn(state: MatrixState, index: number): MatrixState {
  const cells: Record<string, string> = {};
  state.xs.forEach((_, i) => {
    if (i === index) return;
    state.ys.forEach((__, j) => {
      cells[cellKey(i > index ? i - 1 : i, j)] = state.cells[cellKey(i, j)] ?? '';
    });
  });
  return { ...state, xs: state.xs.filter((_, i) => i !== index), cells };
}

export function removeRow(state: MatrixState, index: number): MatrixState {
  const cells: Record<string, string> = {};
  state.xs.forEach((_, i) =>
    state.ys.forEach((__, j) => {
      if (j === index) return;
      cells[cellKey(i, j > index ? j - 1 : j)] = state.cells[cellKey(i, j)] ?? '';
    }),
  );
  return { ...state, ys: state.ys.filter((_, j) => j !== index), cells };
}

// ---------- Sinh bậc theo bước cố định (trục độ dày tường) ----------

export interface StepParams {
  /** Ngưỡng đầu (mm) */
  from: number;
  /** Ngưỡng cuối (mm), luôn có trong kết quả */
  to: number;
  /** Bước (mm), mặc định 10 */
  step?: number;
  /** Giá bậc đầu; null = các bậc "báo giá riêng" */
  startPrice: number | null;
  /** Mỗi bậc cộng thêm (được âm) */
  priceStep: number;
}

export interface StepThreshold {
  threshold: number;
  price: number | null;
}

/** Số bậc tối đa một lần sinh (1..1000 mm bước 10 là 100 bậc) */
export const MAX_GENERATED_STEPS = 200;

/** Ngưỡng from, from+step, ... ≤ to (thêm `to` nếu bước không chia hết); giá tăng đều theo bậc. Rỗng khi tham số sai */
export function generateStepThresholds({ from, to, step = 10, startPrice, priceStep }: StepParams): StepThreshold[] {
  if (!(from > 0) || !(to >= from) || !(step > 0)) return [];
  const result: StepThreshold[] = [];
  for (let t = from; t <= to && result.length < MAX_GENERATED_STEPS; t += step) result.push({ threshold: t, price: null });
  if (result[result.length - 1].threshold < to && result.length < MAX_GENERATED_STEPS) result.push({ threshold: to, price: null });
  return result.map((r, k) => ({ ...r, price: startPrice === null ? null : startPrice + k * priceStep }));
}

/**
 * Ô giá của một biến thể sau khi sinh bậc trên trục `axis`: mỗi bậc nhân với các ngưỡng hiện có của trục còn lại
 * (không có trục còn lại thì một ô mỗi bậc). Thay toàn bộ ô cũ của biến thể.
 */
export function buildStepTiers(
  current: SupplierPriceTier[],
  axis: 'x' | 'y',
  steps: StepThreshold[],
  variantKey: string | null,
): SupplierPriceTier[] {
  const state = matrixFromTiers(current);
  const others = (axis === 'x' ? state.ys : state.xs).map(num);
  return steps.flatMap((s) =>
    others.map((o) =>
      axis === 'x'
        ? { variantKey, xMax: s.threshold, yMax: o, price: s.price }
        : { variantKey, xMax: o, yMax: s.threshold, price: s.price },
    ),
  );
}

/** Biến thể đã có ngưỡng trên trục hoặc ô có giá: sinh bậc sẽ ghi đè, cần hỏi lại */
export const hasStepData = (tiers: SupplierPriceTier[], axis: 'x' | 'y'): boolean =>
  tiers.some((t) => (axis === 'x' ? t.xMax : t.yMax) !== null || t.price !== null);
