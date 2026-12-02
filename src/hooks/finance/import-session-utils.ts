import type { ImportRowState } from '@/config/finance-excel-io';
import type { ImportRowBase } from '@/types';

export const isCanceled = (err: unknown, signal: AbortSignal) =>
  signal.aborted || (err as { code?: string } | null)?.code === 'ERR_CANCELED';

export function stateOfGroup<Row extends ImportRowBase>(rows: Row[]): ImportRowState {
  if (rows.some((r) => r.issues.some((i) => i.severity === 'error'))) return 'error';
  if (rows.some((r) => r.duplicate && r.resolution === null)) return 'duplicate';
  if (rows.some((r) => r.issues.length > 0)) return 'warning';
  return 'ok';
}

/** Dòng thêm tay chưa chạm: ẩn lỗi/trùng do server trả (chỉ để hiển thị, không đổi dữ liệu gốc) */
export const hideServerFeedback = <Row extends ImportRowBase>(row: Row): Row => ({ ...row, issues: [], duplicate: null });

export interface ImportGroup<Row> {
  /** Khóa nhóm: hóa đơn = rowKey, phiếu = số phiếu (các dòng định khoản gộp lại) */
  key: string;
  rows: Row[];
  state: ImportRowState;
}

/** Gom dòng theo khóa nhóm; nhóm toàn dòng "pristine" là `new` (ẩn lỗi server) */
export function groupRows<Row extends ImportRowBase>(
  rows: Row[],
  keyOf: (row: Row) => string,
  pristine: ReadonlySet<string>,
): ImportGroup<Row>[] {
  const map = new Map<string, Row[]>();
  for (const r of rows) {
    const key = keyOf(r);
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }
  return [...map].map(([key, list]) =>
    list.every((r) => pristine.has(r.rowKey))
      ? { key, rows: list.map(hideServerFeedback), state: 'new' as const }
      : { key, rows: list, state: stateOfGroup(list) },
  );
}
