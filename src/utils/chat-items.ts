import { CalendarDays, Clock, FileText, MapPin, MessageSquareWarning, Users, type LucideIcon } from 'lucide-react';
import { getAdjustmentRequests, getAttendances, getLiveLocations } from '@/actions/attendance';
import { getCustomers } from '@/actions/customer';
import { getDocuments } from '@/actions/document';
import { getLeaveRequests } from '@/actions/leave-request';
import { getCustomerTypeLabel } from '@/config/customer';
import { LEAVE_TYPES } from '@/config/leave-request';
import { ADJUSTMENT_STATUS_LABELS, REQUEST_TYPE_LABELS, STAFF_LIVE_STATUS_MAP, getAttendanceStatusLabel } from '@/types';
import type { AssistantComplaintRecord, AssistantCustomerRecord, AssistantDocumentRecord, AssistantLeaveRecord, ChatItemKind, ChatItemRef } from '@/types';
import { fold } from '@/utils/chat-rich';

export interface ChatItemKindInfo {
  /** Lệnh gõ trong ô nhập (không có `/`) */
  command: string;
  /** Tên gọi trong gợi ý */
  noun: string;
  /** Quyền xem; thiếu thì ẩn lệnh */
  permission: string;
  icon: LucideIcon;
  /** Nhãn dưới chân thẻ: nguồn của bản ghi */
  source: string;
  /** Màu nhận diện loại: ô icon và nhãn đầu thẻ */
  tile: string;
  label: string;
  href: (id: ChatItemRef['id']) => string;
}

export const CHAT_ITEM_KINDS: Record<ChatItemKind, ChatItemKindInfo> = {
  leave: { command: 'nghiphep', noun: 'đơn nghỉ phép', permission: 'leave_request:read', icon: CalendarDays, source: 'Đơn xin nghỉ phép', tile: 'bg-amber-50 text-amber-600', label: 'text-amber-700', href: (id) => `/app/leave-requests?id=${id}` },
  complaint: { command: 'khieunai', noun: 'đơn khiếu nại công', permission: 'attendance_request:read', icon: MessageSquareWarning, source: 'Khiếu nại công', tile: 'bg-rose-50 text-rose-600', label: 'text-rose-700', href: (id) => `/app/attendances/adjustments?id=${id}` },
  attendance: { command: 'chamcong', noun: 'bản ghi chấm công', permission: 'attendance:read', icon: Clock, source: 'Hệ thống chấm công', tile: 'bg-emerald-50 text-emerald-600', label: 'text-emerald-700', href: () => '/app/attendances' },
  customer: { command: 'khachhang', noun: 'khách hàng', permission: 'customer:read', icon: Users, source: 'Danh bạ khách hàng', tile: 'bg-teal-50 text-teal-700', label: 'text-teal-700', href: (id) => `/app/customers/${id}` },
  location: { command: 'vitri', noun: 'vị trí nhân sự', permission: 'live_map:read', icon: MapPin, source: 'Bản đồ', tile: 'bg-sky-50 text-sky-600', label: 'text-sky-700', href: (id) => `/app/live-map?staff=${id}` },
  document: { command: 'tailieu', noun: 'tài liệu', permission: 'document:read', icon: FileText, source: 'Kho tài liệu', tile: 'bg-sky-50 text-sky-600', label: 'text-sky-700', href: (id) => `/app/documents/${id}` },
};

export const CHAT_ITEM_ORDER: ChatItemKind[] = ['leave', 'complaint', 'attendance', 'document', 'customer', 'location'];

export const itemKindOfCommand = (command: string): ChatItemKind | undefined => CHAT_ITEM_ORDER.find((k) => CHAT_ITEM_KINDS[k].command === command);

const MAX_ITEMS = 6;
/** Với loại không có ô tìm kiếm ở máy chủ: lấy các bản ghi gần nhất rồi lọc ở máy */
const RECENT = 30;

export const dmy = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '');
/** Nhận cả giờ thuần `HH:MM:SS` lẫn mốc thời gian ISO */
const hm = (iso?: string | null) => {
  if (!iso) return '--:--';
  const time = /^(\d{2}:\d{2})/.exec(iso);
  if (time) return time[1];
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '--:--' : `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
};
/** Dòng giờ vào ra, dùng chung cho đính kèm tay và thẻ APEX */
export const attendanceTimeText = (checkIn?: string | null, checkOut?: string | null): string =>
  checkIn || checkOut ? `Vào ${hm(checkIn)} · Ra ${hm(checkOut)}` : 'Chưa có giờ vào ra';

const LEAVE_STATUS: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', cancelled: 'Đã hủy' };
const match = (items: ChatItemRef[], query: string) => {
  const q = fold(query);
  return items.filter((i) => !q || fold(`${i.title} ${i.person ?? ''} ${i.detail}`).includes(q)).slice(0, MAX_ITEMS);
};

// Một bản ghi -> thẻ đính kèm: dùng chung cho đính kèm tay (lệnh `/`) và thẻ APEX
export const toLeaveItem = (r: AssistantLeaveRecord): ChatItemRef => ({
  kind: 'leave',
  id: r.id,
  title: LEAVE_TYPES.find((t) => t.value === r.leaveType)?.label ?? 'Nghỉ phép',
  person: r.employeeName,
  detail: `Thời gian: ${r.startDate === r.endDate ? dmy(r.startDate) : `${dmy(r.startDate)} - ${dmy(r.endDate)}`}${r.totalDays ? ` · ${r.totalDays} ngày` : ''}`,
  status: LEAVE_STATUS[r.status] ?? r.status,
});

export const toComplaintItem = (r: AssistantComplaintRecord): ChatItemRef => ({
  kind: 'complaint',
  id: r.id,
  title: REQUEST_TYPE_LABELS[r.requestType] ?? 'Khiếu nại công',
  person: r.employeeName,
  detail: `Ngày công: ${dmy(r.workDate)}`,
  status: ADJUSTMENT_STATUS_LABELS[r.status] ?? r.status,
});

export const toDocumentItem = (d: AssistantDocumentRecord): ChatItemRef => ({ kind: 'document', id: d.id, title: d.title, detail: d.code ? `Mã: ${d.code}` : '', status: '' });

export const toCustomerItem = (c: AssistantCustomerRecord): ChatItemRef => ({
  kind: 'customer',
  id: c.id,
  title: c.name,
  detail: [c.phone, c.address].filter(Boolean).join('\n'),
  status: getCustomerTypeLabel(c.type),
});

/** Tìm bản ghi để đính kèm; API tự lọc theo phạm vi quyền của người dùng */
export async function searchChatItems(kind: ChatItemKind, query: string): Promise<ChatItemRef[]> {
  const search = query || undefined;
  if (kind === 'leave') {
    const page = await getLeaveRequests({ search, limit: MAX_ITEMS });
    return page.items.map((r) => toLeaveItem({ ...r, employeeName: r.user?.fullName }));
  }
  if (kind === 'complaint') {
    const page = await getAdjustmentRequests({ search, limit: MAX_ITEMS });
    return page.items.map((r) => toComplaintItem({ ...r, employeeName: r.user?.fullName }));
  }
  if (kind === 'attendance') {
    const page = await getAttendances({ limit: RECENT, sortBy: 'workDate', sortOrder: 'desc' });
    return match(
      page.items.map((a) => ({
        kind,
        id: a.id,
        title: `Chấm công ${dmy(a.workDate)}`,
        person: a.user?.fullName,
        detail: attendanceTimeText(a.checkIn, a.checkOut),
        status: getAttendanceStatusLabel(a.status),
      })),
      query,
    );
  }
  if (kind === 'location') {
    const q = fold(query);
    const staff = (await getLiveLocations()).filter((s) => !q || fold(`${s.userName} ${s.departmentName ?? ''} ${s.positionName ?? ''}`).includes(q));
    return staff.slice(0, MAX_ITEMS).map((s) => ({
      kind,
      id: s.userId,
      title: s.userName,
      person: s.userName,
      avatar: s.avatar ?? undefined,
      detail: [s.positionName || s.departmentName, `Cập nhật ${hm(s.updatedAt)} · ${dmy(s.updatedAt).slice(0, 5)}`].filter(Boolean).join('\n'),
      status: STAFF_LIVE_STATUS_MAP[s.status] ?? s.status,
      lat: s.latitude,
      lng: s.longitude,
    }));
  }
  if (kind === 'customer') {
    const page = await getCustomers({ search, limit: MAX_ITEMS });
    return page.items.map((c) => toCustomerItem({ ...c, phone: c.phone ?? null, address: c.address ?? null }));
  }
  const page = await getDocuments({ search, limit: MAX_ITEMS });
  return page.items.map((d) => toDocumentItem({ ...d, code: d.code ?? null }));
}
