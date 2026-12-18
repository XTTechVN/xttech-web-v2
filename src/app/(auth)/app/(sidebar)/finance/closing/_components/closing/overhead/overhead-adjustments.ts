import type { OverheadAllocationProjectShare, OverheadProjectAdjustment } from '@/types';

/** Ghi chú tối thiểu khi loại công trình hoặc nhập cơ sở tay (khớp BE: 5..500 ký tự) */
export const ADJUSTMENT_NOTE_MIN = 5;
export const ADJUSTMENT_NOTE_MAX = 500;

/** Một dòng điều chỉnh đang soạn trong giao diện (giữ chuỗi gõ tay, chưa ép số) */
export interface OverheadAdjustmentDraft {
  projectId: number;
  code: string;
  name: string;
  included: boolean;
  /** Chữ số do người dùng gõ; rỗng = dùng số sổ cái */
  manualDriver: string;
  note: string;
}

/** Các thứ cha cần để điều khiển phần điều chỉnh tay trong màn xem trước */
export interface OverheadAdjustmentControls {
  canEdit: boolean;
  /** Điều chỉnh đang áp dụng cho bản xem trước hiện tại */
  applied: OverheadAdjustmentDraft[];
  /** Đổi giá trị thì trình soạn dựng lại từ `applied` */
  version: number;
  applying: boolean;
  onApply: (next: OverheadAdjustmentDraft[]) => void;
  onReset: () => void;
  /** Báo cha có thay đổi chưa áp dụng (để khóa nút chạy) */
  onDirtyChange: (dirty: boolean) => void;
}

export function defaultDraft(share: Pick<OverheadAllocationProjectShare, 'projectId' | 'projectCode' | 'projectName'>): OverheadAdjustmentDraft {
  return {
    projectId: share.projectId,
    code: share.projectCode,
    name: share.projectName,
    included: true,
    manualDriver: '',
    note: '',
  };
}

/** Các dòng hiển thị: mọi công trình trong bản xem trước (kèm nháp nếu có) cộng các nháp ngoài bản xem trước */
export function buildRows(
  shares: OverheadAllocationProjectShare[],
  drafts: Record<number, OverheadAdjustmentDraft>,
): OverheadAdjustmentDraft[] {
  const shareIds = new Set(shares.map((s) => s.projectId));
  const fromShares = shares.map((s) => drafts[s.projectId] ?? defaultDraft(s));
  const extra = Object.values(drafts).filter((d) => !shareIds.has(d.projectId));
  return [...fromShares, ...extra];
}

const hasManual = (r: OverheadAdjustmentDraft) => r.included && r.manualDriver !== '';

/** Chỉ giữ dòng khác mặc định (bị loại hoặc có cơ sở tay) */
export function deviatingRows(rows: OverheadAdjustmentDraft[]): OverheadAdjustmentDraft[] {
  return rows.filter((r) => !r.included || hasManual(r));
}

export function toPayload(rows: OverheadAdjustmentDraft[]): OverheadProjectAdjustment[] {
  return deviatingRows(rows).map((r) =>
    r.included
      ? { projectId: r.projectId, included: true, manualDriverValue: Number(r.manualDriver), note: r.note.trim() }
      : { projectId: r.projectId, included: false, note: r.note.trim() },
  );
}

/** Lỗi theo `projectId`; `extraIds` là công trình ngoài bản xem trước (phải có cơ sở tay mới có số để chia) */
export function validateRows(
  rows: OverheadAdjustmentDraft[],
  extraIds: ReadonlySet<number>,
): Record<number, string> {
  const anyManual = rows.some(hasManual);
  const errors: Record<number, string> = {};
  for (const r of rows) {
    const noteOk = r.note.trim().length >= ADJUSTMENT_NOTE_MIN;
    if (!r.included) {
      if (!noteOk) errors[r.projectId] = `Nhập ghi chú tối thiểu ${ADJUSTMENT_NOTE_MIN} ký tự khi loại công trình khỏi phân bổ.`;
    } else if (r.manualDriver !== '') {
      if (Number(r.manualDriver) <= 0) errors[r.projectId] = 'Cơ sở nhập tay phải lớn hơn 0.';
      else if (!noteOk) errors[r.projectId] = `Nhập ghi chú tối thiểu ${ADJUSTMENT_NOTE_MIN} ký tự khi dùng cơ sở nhập tay.`;
    } else if (anyManual) {
      errors[r.projectId] = 'Đã nhập cơ sở tay cho công trình khác, công trình này cũng cần giá trị lớn hơn 0 (hoặc bỏ tích tham gia).';
    } else if (extraIds.has(r.projectId)) {
      errors[r.projectId] = 'Công trình chưa có chi phí trong kỳ: nhập cơ sở nhập tay, hoặc bấm Gỡ.';
    }
  }
  return errors;
}

export function evaluateRows(
  rows: OverheadAdjustmentDraft[],
  shares: OverheadAllocationProjectShare[],
  applied: OverheadAdjustmentDraft[],
) {
  const shareIds = new Set(shares.map((s) => s.projectId));
  const extraIds = new Set(rows.filter((r) => !shareIds.has(r.projectId)).map((r) => r.projectId));
  const errors = validateRows(rows, extraIds);
  const dirty = JSON.stringify(toPayload(rows)) !== JSON.stringify(toPayload(applied));
  return { errors, extraIds, hasError: Object.keys(errors).length > 0, dirty };
}

/** Câu nhắc số công trình bị loại / nhập tay trong hộp xác nhận chạy; rỗng khi không có điều chỉnh */
export function describeAdjustments(applied: OverheadAdjustmentDraft[]): string {
  const excluded = applied.filter((r) => !r.included).length;
  const manual = applied.filter((r) => r.included && r.manualDriver !== '').length;
  const parts: string[] = [];
  if (excluded > 0) parts.push(`${excluded} công trình bị loại khỏi phân bổ`);
  if (manual > 0) parts.push(`${manual} công trình dùng cơ sở nhập tay`);
  return parts.length > 0 ? `Có điều chỉnh tay: ${parts.join(', ')}. ` : '';
}

/** Có công trình dùng cơ sở nhập tay: cột "cơ sở" mang đơn vị tự chọn, không phải tiền */
export const hasManualBase = (shares: OverheadAllocationProjectShare[]): boolean =>
  shares.some((s) => s.isManual === true);

/** Số thuần theo định dạng Việt Nam, dùng cho cơ sở nhập tay */
export const formatPlainNumber = (value: number): string => value.toLocaleString('vi-VN');
