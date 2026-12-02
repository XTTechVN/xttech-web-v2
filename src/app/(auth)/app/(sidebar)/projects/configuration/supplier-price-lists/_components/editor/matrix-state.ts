import type { SupplierPriceTier } from '@/types';

// Trạng thái cục bộ của lưới giá: ngưỡng X (cột), ngưỡng Y (hàng) và giá từng ô, đều là chuỗi để gõ dở được.
// '' ở ngưỡng = "trở lên" (null); '' ở ô giá = "báo giá riêng" (null)

export interface MatrixState {
  xs: string[];
  ys: string[];
  cells: Record<string, string>;
}

export const cellKey = (i: number, j: number) => `${i}:${j}`;

const str = (v: number | null) => (v === null ? '' : String(v));
const num = (s: string): number | null => (s.trim() === '' ? null : Number(s));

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
