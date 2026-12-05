/** Đi muộn / về sớm: tách phần có phép (đơn đã duyệt) và phần không phép. Dùng chung cho mọi màn hình. */
interface LateFields {
  isLate?: boolean | null;
  lateMinutes?: number | null;
  excusedLateMinutes?: number | null;
}

interface EarlyFields {
  isEarlyLeave?: boolean | null;
  earlyLeaveMinutes?: number | null;
  excusedEarlyLeaveMinutes?: number | null;
}

function split(flag?: boolean | null, total?: number | null, excused?: number | null) {
  const all = total ?? 0;
  const allowed = excused ?? 0;
  const unexcused = Math.max(0, all - allowed);
  return { counted: (!!flag || all > 0) && !(allowed > 0 && unexcused === 0), unexcused, excused: allowed };
}

export const lateSplit = (r: LateFields) => split(r.isLate, r.lateMinutes, r.excusedLateMinutes);
export const earlySplit = (r: EarlyFields) => split(r.isEarlyLeave, r.earlyLeaveMinutes, r.excusedEarlyLeaveMinutes);

function describe(label: string, s: ReturnType<typeof split>) {
  const parts = [s.counted ? `${label} ${s.unexcused} phút` : null, s.excused > 0 ? `${label} có phép ${s.excused} phút` : null];
  return parts.filter(Boolean).join(' · ') || null;
}

/** "Muộn 30 phút · Muộn có phép 60 phút"; không muộn thì null */
export const lateText = (r: LateFields) => describe('Muộn', lateSplit(r));
export const earlyText = (r: EarlyFields) => describe('Sớm', earlySplit(r));

/** Có muộn hoặc về sớm KHÔNG phép. `status` dự phòng cho bản ghi chỉ có trạng thái, không có cờ. */
export function isUnexcusedLateOrEarly(r: LateFields & EarlyFields & { status?: string | null }) {
  const late = lateSplit(r);
  const early = earlySplit(r);
  if (late.counted || early.counted) return true;
  if (late.excused > 0 || early.excused > 0) return false;
  return ['late', 'early_leave', 'late_and_early_leave'].includes(r.status?.toLowerCase() ?? '');
}

/** Dòng tổng hợp phần có phép trong báo cáo; không có ngày nào thì null */
export const excusedSummary = (days?: number | null, minutes?: number | null) =>
  days ? `Có phép: ${days} ngày (${minutes ?? 0}p)` : null;

/** Đơn xin đi muộn / xin về sớm (khác nhóm khiếu nại sửa giờ chấm công) */
export const isLateEarlyType = (type: string) => type === 'late_arrival' || type === 'early_leave';
