import { Tag } from '@/components-remake';
import type { AuditLog } from '@/types';

// Mã hành động → câu đọc được; mã lạ giữ nguyên để không đoán sai
const ACTIONS: Record<string, string> = {
  PLATFORM_VIEW_ASSISTANT: 'Xem trợ lý AI',
  PLATFORM_VIEW_ASSISTANT_USAGE: 'Xem mức dùng trợ lý',
  PLATFORM_VIEW_AUDIT_LOGS: 'Xem nhật ký',
  PLATFORM_VIEW_USERS: 'Xem người dùng',
  PLATFORM_VIEW_ROLES: 'Xem vai trò',
  PLATFORM_DELETE_ORGANIZATION: 'Xóa doanh nghiệp',
  PLATFORM_VIEW_ORGANIZATIONS: 'Xem danh sách doanh nghiệp',
  PLATFORM_VIEW_STATS: 'Xem số liệu nền tảng',
  PLATFORM_VIEW_ALL_USERS: 'Xem người dùng toàn nền tảng',
  PLATFORM_CHANGE_SUBSCRIPTION: 'Đổi gói',
  PLATFORM_CANCEL_SUBSCRIPTION: 'Hủy gói',
  PLATFORM_SET_SUBSCRIPTION_ADDONS: 'Đổi mục mua thêm',
  PLATFORM_CREATE_PLAN: 'Tạo gói dịch vụ',
  PLATFORM_UPDATE_PLAN: 'Sửa gói dịch vụ',
  PLATFORM_CREATE_ADDON: 'Tạo mục mua thêm',
  PLATFORM_UPDATE_ADDON: 'Sửa mục mua thêm',
  PLATFORM_UPDATE_MODULE: 'Sửa phân hệ',
  PLATFORM_UPDATE_RETAIL_PRICES: 'Sửa giá mua lẻ',
  PLATFORM_UPDATE_TRIAL_SETTINGS: 'Sửa cài đặt dùng thử',
};
const VERBS: Record<string, string> = { POST: 'Tạo', PUT: 'Cập nhật', PATCH: 'Cập nhật', DELETE: 'Xóa' };

const actionText = (action: string) => ACTIONS[action] ?? (VERBS[action.split('_')[0]] ? `${VERBS[action.split('_')[0]]} dữ liệu` : action);

/** `compact`: cột hẹp, giờ và kết quả nằm dưới tên thay vì sang phải */
export function AuditRow({ log: l, compact }: { log: AuditLog; compact?: boolean }) {
  const target = l.targetId ?? l.target_id;
  const failed = l.status !== 'SUCCESS';
  // Tab Nhật ký cần đủ ngày giờ để tra cứu; cột hẹp chỉ cần ngày tháng, giờ phút
  const time = new Date(l.timestamp).toLocaleString('vi-VN', compact ? { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' } : undefined);
  return (
    <div
      title={`${l.action} · ${l.resource}${target ? ` #${target}` : ''}`}
      className={`flex min-h-14 flex-col justify-center gap-0.5 px-4 py-2 ${compact ? '' : 'md:flex-row md:items-center md:justify-between md:gap-4'}`}
    >
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="min-w-0 truncate text-sm font-medium text-slate-900">{actionText(l.action)}</span>
          {failed && <Tag tone="red" className="flex-none">Lỗi</Tag>}
        </span>
        <span className="block truncate text-xs text-slate-500">
          {l.actor.userName ?? l.actor.user_name ?? 'Hệ thống'}
          {compact && ` · ${time}`}
        </span>
      </span>
      {!compact && <span className="flex-none text-xs tabular-nums text-slate-500">{time}</span>}
    </div>
  );
}
