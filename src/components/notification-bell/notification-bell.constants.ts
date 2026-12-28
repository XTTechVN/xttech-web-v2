import { CalendarDays, Clock, Lightbulb, ListChecks, PackageOpen, ReceiptText, type LucideIcon } from 'lucide-react';
import type { NotificationEventCode } from '@/types';

/** Màu nói lên việc cần làm: chờ xử lý (hổ phách), xong (xanh lá), hủy (đỏ), còn lại theo màu chính */
const TONE = {
  info: 'bg-primary/10 text-primary',
  waiting: 'bg-amber-50 text-amber-600',
  done: 'bg-emerald-50 text-emerald-600',
  cancelled: 'bg-red-50 text-red-600',
} as const;

export const EVENT_STYLES: Record<NotificationEventCode, { icon: LucideIcon; tone: string }> = {
  'task.assigned': { icon: ListChecks, tone: TONE.info },
  'task.completed': { icon: ListChecks, tone: TONE.done },
  'voucher.awaiting_post': { icon: ReceiptText, tone: TONE.waiting },
  'voucher.awaiting_cashier': { icon: ReceiptText, tone: TONE.waiting },
  'voucher.awaiting_non_invoice': { icon: ReceiptText, tone: TONE.waiting },
  'voucher.posted': { icon: ReceiptText, tone: TONE.done },
  'voucher.approved': { icon: ReceiptText, tone: TONE.done },
  'voucher.voided': { icon: ReceiptText, tone: TONE.cancelled },
  'warehouse_receipt.awaiting_approval': { icon: PackageOpen, tone: TONE.waiting },
  'warehouse_receipt.approved': { icon: PackageOpen, tone: TONE.done },
  'warehouse_receipt.cancelled': { icon: PackageOpen, tone: TONE.cancelled },
  'leave_request.created': { icon: CalendarDays, tone: TONE.waiting },
  'leave_request.reviewed': { icon: CalendarDays, tone: TONE.info },
  'attendance_request.created': { icon: Clock, tone: TONE.waiting },
  'attendance_request.reviewed': { icon: Clock, tone: TONE.info },
  'attendance.shift_upcoming': { icon: Clock, tone: TONE.info },
  'attendance.checkin_missed': { icon: Clock, tone: TONE.waiting },
  'suggestion.created': { icon: Lightbulb, tone: TONE.waiting },
  'suggestion.reviewed': { icon: Lightbulb, tone: TONE.info },
};

/** Mã bản ghi trong nội dung (CV-2026-0008, PC-2026-0001...): không cho ngắt dòng giữa mã */
export const RECORD_CODE = /([A-Z]{2,5}-\d{4}-\d+)/g;
