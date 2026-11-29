import {
  POSITION_CODE_FORBIDDEN_CHARS,
  POSITION_CODE_MAX_LENGTH,
  POSITION_QUANTITY_MAX,
  POSITION_QUANTITY_MIN,
  type PositionCodeErrorKey,
} from '@/config/position-group';
import type { ProjectDoorPosition } from '@/types';

/** Một card trên lưới vị trí cửa: 1 cửa đơn hoặc N cửa cùng `doorGroupId` */
export interface PositionGroup {
  /** `g:{doorGroupId}` hoặc `p:{id}` (cửa đơn) - ổn định giữa các lần tải lại */
  key: string;
  groupId: string | null;
  /** Thứ tự `id` tăng dần */
  members: ProjectDoorPosition[];
  /** Cửa đại diện = thành viên có `id` nhỏ nhất (dùng `revision` của cửa này khi sửa nhóm) */
  representative: ProjectDoorPosition;
}

/**
 * Gom danh sách vị trí cửa thành các card, giữ thứ tự xuất hiện đầu tiên của từng nhóm.
 * Cửa `doorGroupId = null` (kể cả dữ liệu cũ nhiều mã trong 1 chuỗi) là card đơn.
 */
export function groupPositions(positions: ProjectDoorPosition[]): PositionGroup[] {
  const order: string[] = [];
  const buckets = new Map<string, { groupId: string | null; members: ProjectDoorPosition[] }>();
  for (const pos of positions) {
    const groupId = pos.doorGroupId ?? null;
    const key = groupId ? `g:${groupId}` : `p:${pos.id}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.members.push(pos);
    } else {
      buckets.set(key, { groupId, members: [pos] });
      order.push(key);
    }
  }
  return order.map((key) => {
    const { groupId, members } = buckets.get(key)!;
    const sorted = members.length > 1 ? [...members].sort((a, b) => a.id - b.id) : members;
    return { key, groupId, members: sorted, representative: sorted[0] };
  });
}

/**
 * Rút gọn các mã của 1 card để làm tiêu đề: chỉ bỏ tiền tố chung khi mọi mã cùng tiền tố
 * tính đến dấu `-` cuối ("T1-S3", "T1-S4" -> "T1-S3, S4"); nếu không thì in đủ.
 */
export function formatGroupCodes(codes: string[]): { text: string; full: string } {
  const full = codes.join(', ');
  if (codes.length < 2) return { text: full, full };
  const prefixOf = (code: string) => code.slice(0, code.lastIndexOf('-') + 1);
  const prefix = prefixOf(codes[0]);
  const canShorten =
    prefix.length > 0 && codes.every((code) => prefixOf(code) === prefix && code.length > prefix.length);
  if (!canShorten) return { text: full, full };
  return { text: [codes[0], ...codes.slice(1).map((code) => code.slice(prefix.length))].join(', '), full };
}

/**
 * Gợi ý `count` mã liền sau `firstCode` ("T1-S3" -> "T1-S4", "T1-S5"), bỏ qua mã đã có trong dự án
 * (không phân biệt hoa thường). Số cuối được tăng dần và giữ độ rộng số 0 đứng đầu.
 */
export function suggestSequentialCodes(
  firstCode: string,
  count: number,
  takenCodes: Iterable<string> = [],
): string[] {
  const trimmed = firstCode.trim();
  const taken = new Set<string>();
  for (const code of takenCodes) taken.add(code.trim().toLowerCase());
  taken.add(trimmed.toLowerCase());

  const match = /^(.*?)(\d+)$/.exec(trimmed);
  const prefix = match ? match[1] : `${trimmed}-`;
  const startNumber = match ? Number(match[2]) : 1;
  const width = match && match[2].length > 1 && match[2].startsWith('0') ? match[2].length : match ? 1 : 2;

  const result: string[] = [];
  let next = startNumber + 1;
  while (result.length < count && next < startNumber + 100_000) {
    const candidate = `${prefix}${String(next).padStart(width, '0')}`;
    next += 1;
    if (taken.has(candidate.toLowerCase())) continue;
    taken.add(candidate.toLowerCase());
    result.push(candidate);
  }
  return result;
}

/** Số lượng hợp lệ 1..100 (giá trị rỗng/NaN về mức tối thiểu) */
export function clampPositionQuantity(quantity: number): number {
  const value = Math.floor(Number(quantity) || 0);
  return Math.min(POSITION_QUANTITY_MAX, Math.max(POSITION_QUANTITY_MIN, value));
}

/** Đệm/cắt danh sách mã cho đúng `quantity` phần tử (ô thiếu là chuỗi rỗng) */
export function padPositionCodes(codes: string[], quantity: number): string[] {
  return Array.from({ length: clampPositionQuantity(quantity) }, (_, index) => codes[index] ?? '');
}

/**
 * Kiểm từng ô mã: rỗng, ký tự cấm, quá dài, trùng trong danh sách, trùng mã đã có trong dự án
 * (không phân biệt hoa thường). Trả mảng cùng độ dài `padPositionCodes`, phần tử là khóa lỗi hoặc null.
 */
export function validatePositionCodes(
  codes: string[],
  quantity: number,
  existingCodes: Iterable<string> = [],
): (PositionCodeErrorKey | null)[] {
  const padded = padPositionCodes(codes, quantity).map((code) => code.trim());
  const existing = new Set<string>();
  for (const code of existingCodes) existing.add(code.trim().toLowerCase());

  const seen = new Map<string, number>();
  padded.forEach((code) => {
    const lower = code.toLowerCase();
    seen.set(lower, (seen.get(lower) ?? 0) + 1);
  });

  return padded.map((code) => {
    if (!code) return 'empty';
    if (POSITION_CODE_FORBIDDEN_CHARS.test(code)) return 'forbiddenChars';
    if (code.length > POSITION_CODE_MAX_LENGTH) return 'tooLong';
    const lower = code.toLowerCase();
    if ((seen.get(lower) ?? 0) > 1) return 'duplicateInList';
    if (existing.has(lower)) return 'duplicateInProject';
    return null;
  });
}

export function hasPositionCodeErrors(
  codes: string[],
  quantity: number,
  existingCodes: Iterable<string> = [],
): boolean {
  return validatePositionCodes(codes, quantity, existingCodes).some(Boolean);
}

export interface PositionGroupSummary {
  count: number;
  totalAreaM2: number;
  isMixedStatus: boolean;
  isMixedCostStatus: boolean;
  isMixedPrice: boolean;
  measuredCount: number;
  codes: string[];
}

/** Số liệu tổng hợp để hiển thị card gộp */
export function summarizePositionGroup(group: PositionGroup): PositionGroupSummary {
  const { members, representative: rep } = group;
  return {
    count: members.length,
    totalAreaM2: members.reduce((sum, pos) => sum + (pos.areaM2 ?? 0), 0),
    isMixedStatus: members.some((pos) => pos.status !== rep.status),
    isMixedCostStatus: members.some((pos) => pos.costStatus !== rep.costStatus),
    isMixedPrice: members.some((pos) => (pos.supplierCostPrice || 0) !== (rep.supplierCostPrice || 0)),
    measuredCount: members.filter((pos) => pos.isMeasured).length,
    codes: members.map((pos) => pos.code),
  };
}

/** Chọn cả nhóm: trả `id` mọi cửa cùng `doorGroupId` với cửa `id` (cửa đơn trả chính nó) */
export function expandToGroupIds(positions: ProjectDoorPosition[], id: number): number[] {
  const target = positions.find((pos) => pos.id === id);
  if (!target?.doorGroupId) return [id];
  return positions.filter((pos) => pos.doorGroupId === target.doorGroupId).map((pos) => pos.id);
}
