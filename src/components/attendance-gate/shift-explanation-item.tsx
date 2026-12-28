'use client';

import { CalendarDays, Plus, X } from 'lucide-react';
import { Textarea } from '@/components/textarea';
import { Button, Chip, DateTimeField } from '@/components-remake';
import { ATTENDANCE_REASON_LABELS, EXPLANATION_REASONS } from '@/config/attendance';
import type { AttendanceReasonCode, MissingShift, ShiftExplanation } from '@/types';

export interface ExplanationDraft {
  checkIn: string;
  checkOut: string;
  reasonCode: AttendanceReasonCode | null;
  note: string;
  overtime: { startTime: string; endTime: string; reason: string } | null;
}

export type DraftErrors = Partial<Record<'checkIn' | 'checkOut' | 'reason' | 'note' | 'overtimeTime' | 'overtimeReason', string>>;

const hhmm = (v?: string | null) => v?.slice(0, 5) ?? '';

export const toDraft = (m: MissingShift): ExplanationDraft => ({
  checkIn: hhmm(m.checkIn ?? m.suggestedCheckIn),
  checkOut: hhmm(m.suggestedCheckOut),
  reasonCode: m.suggestedReasonCode,
  note: '',
  overtime: null,
});

export function checkDraft(d: ExplanationDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!d.checkIn) errors.checkIn = 'Vui lòng nhập giờ vào';
  if (!d.checkOut) errors.checkOut = 'Vui lòng nhập giờ ra';
  if (!d.reasonCode) errors.reason = 'Vui lòng chọn lý do';
  if (d.reasonCode === 'other' && !d.note.trim()) errors.note = 'Vui lòng ghi rõ lý do';
  if (d.overtime) {
    if (!d.overtime.startTime || !d.overtime.endTime) errors.overtimeTime = 'Vui lòng nhập đủ giờ tăng ca';
    else if (d.overtime.endTime <= d.overtime.startTime) errors.overtimeTime = 'Giờ kết thúc phải sau giờ bắt đầu';
    if (!d.overtime.reason.trim()) errors.overtimeReason = 'Vui lòng nhập nội dung tăng ca';
  }
  return errors;
}

export const toExplanation = (m: MissingShift, d: ExplanationDraft): ShiftExplanation => ({
  attendanceId: m.attendanceId,
  checkIn: m.checkIn ? null : d.checkIn,
  checkOut: d.checkOut,
  reasonCode: d.reasonCode ?? 'other',
  note: d.note.trim() || null,
  overtime: d.overtime && { ...d.overtime, reason: d.overtime.reason.trim() },
});

const dayLabel = (d: string) => {
  const weekday = new Date(`${d}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'long' });
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${d.split('-').reverse().join('/')}`;
};

const ErrorText = ({ children }: { children?: string }) => (children ? <p className="mt-1.5 text-xs text-red-500">{children}</p> : null);

interface Props {
  item: MissingShift;
  draft: ExplanationDraft;
  errors: DraftErrors;
  disabled: boolean;
  canAddOvertime: boolean;
  onChange: (patch: Partial<ExplanationDraft>) => void;
  /** Không có = không được tạo đơn nghỉ cho ca này */
  onLeave?: () => void;
}

// Một ca thiếu công: giờ đã điền sẵn theo gợi ý, nhân viên chỉ sửa khi khác thực tế
export function ShiftExplanationItem({ item, draft, errors, disabled, canAddOvertime, onChange, onLeave }: Props) {
  const { overtime } = draft;
  // Lý do đã báo lúc không chấm được (camera, định vị) không có sẵn trong danh sách: đưa lên đầu
  const suggested = item.suggestedReasonCode;
  const reasons = suggested && !EXPLANATION_REASONS.includes(suggested) ? [suggested, ...EXPLANATION_REASONS] : EXPLANATION_REASONS;
  const setOvertime = (patch: Partial<NonNullable<ExplanationDraft['overtime']>>) => overtime && onChange({ overtime: { ...overtime, ...patch } });

  return (
    <section className="rounded-block border border-slate-200 p-3">
      <h3 className="font-heading text-sm font-semibold text-slate-900">
        {item.shiftName} · {dayLabel(item.workDate)}
      </h3>
      <p className="mt-0.5 text-xs text-slate-500">
        {item.kind === 'absent' ? 'Không có giờ vào và giờ ra' : `Đã vào ca lúc ${hhmm(item.checkIn)}, chưa chấm ra`}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {!item.checkIn && (
          <DateTimeField label="Giờ vào *" mode="time" value={draft.checkIn} disabled={disabled} onChange={(checkIn) => onChange({ checkIn })} error={errors.checkIn} />
        )}
        <DateTimeField label="Giờ ra *" mode="time" value={draft.checkOut} disabled={disabled} onChange={(checkOut) => onChange({ checkOut })} error={errors.checkOut} />
      </div>

      <div className="mt-3">
        <p className="mb-1.5 text-xs font-medium text-slate-600">Lý do *</p>
        <div className="flex flex-wrap gap-2">
          {reasons.map((code) => (
            <Chip key={code} disabled={disabled} selected={draft.reasonCode === code} onClick={() => onChange({ reasonCode: code })}>
              {ATTENDANCE_REASON_LABELS[code]}
            </Chip>
          ))}
        </div>
        <ErrorText>{errors.reason}</ErrorText>
      </div>

      {draft.reasonCode === 'other' && (
        <div className="mt-3">
          <Textarea label="Ghi rõ lý do *" rows={2} fullWidth disabled={disabled} value={draft.note} error={errors.note} onChange={(e) => onChange({ note: e.target.value })} />
        </div>
      )}

      {item.overtime && (
        <p className="mt-3 text-xs text-slate-500">
          Đã có đơn tăng ca {hhmm(item.overtime.startTime)} - {hhmm(item.overtime.endTime)} cho ngày này.
        </p>
      )}

      {overtime && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-900">Tăng ca</p>
            <button
              type="button"
              aria-label="Bỏ tăng ca"
              disabled={disabled}
              onClick={() => onChange({ overtime: null })}
              className="flex size-10 cursor-pointer items-center justify-center rounded-control text-slate-500 active:bg-slate-100 md:size-8 md:hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DateTimeField label="Từ giờ *" mode="time" value={overtime.startTime} disabled={disabled} onChange={(startTime) => setOvertime({ startTime })} />
            <DateTimeField label="Đến giờ *" mode="time" value={overtime.endTime} disabled={disabled} onChange={(endTime) => setOvertime({ endTime })} />
          </div>
          <ErrorText>{errors.overtimeTime}</ErrorText>
          <div className="mt-3">
            <Textarea
              label="Nội dung công việc *"
              rows={2}
              fullWidth
              disabled={disabled}
              value={overtime.reason}
              error={errors.overtimeReason}
              onChange={(e) => setOvertime({ reason: e.target.value })}
            />
          </div>
        </div>
      )}

      {((canAddOvertime && !overtime) || onLeave) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canAddOvertime && !overtime && (
            <Button
              variant="outline"
              icon={<Plus size={16} />}
              disabled={disabled}
              onClick={() => onChange({ overtime: { startTime: hhmm(item.suggestedCheckOut), endTime: '', reason: '' } })}
            >
              Thêm tăng ca
            </Button>
          )}
          {onLeave && (
            <Button variant="outline" icon={<CalendarDays size={16} />} disabled={disabled} onClick={onLeave}>
              Tạo đơn nghỉ phép
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
