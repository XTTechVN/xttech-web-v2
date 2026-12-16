import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  ClipboardCheck,
  ClockAlert,
  Lightbulb,
  LucideIcon,
  MapPin,
  Users,
} from 'lucide-react';

export type QuickActionBadgeKey =
  | 'pendingLeavesCount'
  | 'pendingAdjustmentsCount'
  | 'pendingTasksCount';

export type QuickActionTone =
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'sky'
  | 'cyan'
  | 'violet'
  | 'indigo'
  | 'pink'
  | 'yellow'
  | 'teal';

// Lớp Tailwind phải viết nguyên chữ (không ghép chuỗi) thì mới được sinh ra khi build.
// Nền nhạt + biểu tượng đậm cùng tông; hover đậm nền thêm một bậc.
export const QUICK_ACTION_TONES: Record<QuickActionTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100',
  rose: 'bg-rose-50 text-rose-600 group-hover:bg-rose-100',
  amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-100',
  sky: 'bg-sky-50 text-sky-600 group-hover:bg-sky-100',
  cyan: 'bg-cyan-50 text-cyan-700 group-hover:bg-cyan-100',
  violet: 'bg-violet-50 text-violet-600 group-hover:bg-violet-100',
  indigo: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
  pink: 'bg-pink-50 text-pink-600 group-hover:bg-pink-100',
  yellow: 'bg-yellow-50 text-yellow-700 group-hover:bg-yellow-100',
  teal: 'bg-teal-50 text-teal-700 group-hover:bg-teal-100',
};

export interface QuickActionConfig {
  id: string;
  title: string;
  href: string;
  icon: LucideIcon;
  tone: QuickActionTone;
  // Hiện khi có MỘT trong các quyền này (cùng quyền với mục menu tương ứng)
  permissions: string[];
  badgeKey?: QuickActionBadgeKey;
}

export const QUICK_ACTIONS_COLLAPSED_LIMIT = 8;
export const QUICK_ACTIONS_PINNED_COUNT = QUICK_ACTIONS_COLLAPSED_LIMIT - 1;
export const QUICK_ACTIONS_STORAGE_PREFIX = 'xttech_quick_actions_order_v1';
export const QUICK_ACTIONS_ORDER_EVENT = 'xttech-quick-actions-order-change';

/**
 * Danh mục tiện ích mở rộng tập trung.
 * Khi hệ thống bổ sung tính năng mới, chỉ cần thêm 1 mục vào danh sách này.
 */
export const QUICK_ACTIONS_REGISTRY: QuickActionConfig[] = [
  {
    id: 'tasks',
    permissions: ['staff_task:read'],
    title: 'Công việc',
    href: '/app/tasks',
    icon: ClipboardCheck,
    tone: 'emerald',
    badgeKey: 'pendingTasksCount',
  },
  {
    id: 'live-map',
    permissions: ['live_map:read'],
    title: 'Bản đồ Live',
    href: '/app/live-map',
    icon: MapPin,
    tone: 'rose',
  },
  {
    id: 'leave-requests',
    permissions: ['leave_request:read'],
    title: 'Nghỉ phép',
    href: '/app/leave-requests',
    icon: CalendarOff,
    tone: 'amber',
    badgeKey: 'pendingLeavesCount',
  },
  {
    id: 'adjustments',
    permissions: ['attendance_request:read'],
    title: 'Khiếu nại',
    href: '/app/attendances/adjustments',
    icon: ClockAlert,
    tone: 'sky',
    badgeKey: 'pendingAdjustmentsCount',
  },
  {
    id: 'payroll',
    permissions: ['attendance:read'],
    title: 'Chấm công',
    href: '/app/attendances',
    icon: CalendarCheck,
    tone: 'cyan',
  },
  {
    id: 'roster',
    permissions: ['attendance_report:read'],
    title: 'Lịch đi làm',
    href: '/app/attendances/roster',
    icon: CalendarDays,
    tone: 'violet',
  },
  {
    id: 'projects',
    permissions: ['project:read'],
    title: 'Dự án',
    href: '/app/projects',
    icon: Building2,
    tone: 'indigo',
  },
  {
    id: 'employees',
    permissions: ['user:create'],
    title: 'Nhân sự',
    href: '/app/employees',
    icon: Users,
    tone: 'pink',
  },
  {
    id: 'suggestions',
    permissions: ['suggestion:read'],
    title: 'Góp ý',
    href: '/app/suggestions',
    icon: Lightbulb,
    tone: 'yellow',
  },
  {
    id: 'reports',
    permissions: ['attendance:update'],
    title: 'Báo cáo',
    href: '/app/attendances?tab=stats',
    icon: BarChart3,
    tone: 'teal',
  },
];

export const parseSavedOrder = (raw: string): string[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
};

export const applyQuickActionsOrder = (
  actions: QuickActionConfig[],
  savedOrder: string[]
): QuickActionConfig[] => {
  if (savedOrder.length === 0) return actions;

  const orderIndex = new Map<string, number>();
  savedOrder.forEach((id, index) => orderIndex.set(id, index));

  return [...actions].sort((a, b) => {
    const idxA = orderIndex.get(a.id);
    const idxB = orderIndex.get(b.id);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return 0;
  });
};
