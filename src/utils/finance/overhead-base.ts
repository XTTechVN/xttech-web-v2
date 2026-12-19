import type { OverheadAllocationPreview } from '@/types';

/**
 * Ý nghĩa của `baseAmount` / `totalBaseAmount` trong bản xem trước:
 * - `direct`: cơ sở (tiền) của tiêu thức duy nhất
 * - `manual`: số đo tự chọn, không phải tiền (tiêu thức duy nhất là nhập tay)
 * - `allocated`: nhiều tiêu thức theo nhóm TK, BE trả tổng tiền đã phân bổ
 */
export type OverheadBaseKind = 'direct' | 'manual' | 'allocated';

export function getOverheadBaseKind(preview: OverheadAllocationPreview): OverheadBaseKind {
  // Tiêu thức thực dùng tính theo các TK có pool (khớp BE): quy tắc của TK, không có thì tiêu thức cả năm.
  // Không đếm trực tiếp trên `appliedRules` vì quy tắc có thể không có pool, hoặc TK có pool lại không có quy tắc
  const rules = new Map((preview.appliedRules ?? []).map((r) => [r.accountCode, r.basis]));
  const bases = new Set(
    (preview.poolByAccount ?? []).map((l) => rules.get(l.accountCode) ?? preview.allocationBasis),
  );
  if (bases.size > 1) return 'allocated';
  const [basis = preview.allocationBasis] = bases;
  // Không có quy tắc nhưng nhập cơ sở tay: tiêu thức vẫn là của năm, nhận biết qua `isManual`
  return basis === 'manual_driver' || preview.shares.some((s) => s.isManual === true) ? 'manual' : 'direct';
}

/** Chi phí chung còn lại chưa phân bổ của kỳ theo bản xem trước */
export function getOverheadRemaining(preview: OverheadAllocationPreview): number {
  const pool = preview.totalPoolDeductible + preview.totalPoolNonDeductible;
  // Xem trước bổ sung: pool trả về chính là phần còn lại sẽ phân bổ
  if (preview.mode === 'supplement') return pool;
  const lines = preview.poolByAccount ?? [];
  if (lines.length > 0) return lines.reduce((sum, l) => sum + l.remaining, 0);
  const allocated =
    (preview.alreadyAllocatedDeductible ?? 0) + (preview.alreadyAllocatedNonDeductible ?? 0);
  return Math.max(0, pool - allocated);
}

/** Còn dòng pool khác 0 (kể cả âm), dù tổng ròng có thể bằng 0 */
export function hasOpenPoolLines(preview: OverheadAllocationPreview): boolean {
  return (preview.poolByAccount ?? []).some((l) => l.remaining !== 0);
}

/** Phiếu chỉ cấn trừ giữa các tài khoản chi phí chung, không có tiền phân bổ vào công trình */
export function isOverheadOffsetOnly(preview: OverheadAllocationPreview): boolean {
  return preview.totalPoolDeductible + preview.totalPoolNonDeductible === 0 && hasOpenPoolLines(preview);
}

/** Tỷ lệ công suất để hiển thị, ví dụ `105,5%`; `—` khi không có số */
export function formatCapacityPercent(percent: number | null | undefined): string {
  return percent == null ? '—' : `${percent.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
}
