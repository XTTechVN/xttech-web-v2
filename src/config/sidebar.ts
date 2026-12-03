import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  History,
  FileText,
  Compass,
  Users,
  FolderKanban,
  Building2,
  MessageSquarePlus,
  ClockAlert,
  Folder,
  Warehouse,
  ShieldCheck,
  ClipboardCheck,
  CalendarDays,
  Handshake,
  Boxes,
  Share2,
  ScrollText,
  Trash2,
  Landmark,
  BarChart3,
  Wallet,
  ArrowLeftRight,
  BookOpenCheck,
  FileSpreadsheet,
  Settings,
} from 'lucide-react';
import { SidebarItemProps as SidebarItemType, SidebarSectionProps as SidebarSectionType } from '@/components';

export const acceptedSections = [
  'dashboard',
  'attendances',
  'attendances-root',
  'attendances-adjustments',
  'attendances-payroll',
  'adjustments',
  'employees',
  'employees-root',
  'roles',
  'suggestions',
  'departments',
  'projects',
  'projects-root',
  'quotations',
  'warehouse',
  'customers',
  'customers-root',
  'providers',
  'customer-providers',
  'configurations',
  'configurations-root',
  'brand',
  'series',
  'profile-bars',
  'glass-gaskets',
  'aluminum',
  'doors',
  'door-templates',
  'supplier-doors',
  'supplier-price-lists',
  'accessories',
  'accessory-combos',
  'materials',
  'quotations',
  'extra-options',
  'formulas',
  'attendances-reports',
  'live-map',
  'app-versions',
  'access-roles',
  'leave-request',
  'attendances-roster',
  'documents-root',
  'document-categories',
  'documents-list',
  'documents-my',
  'documents-shared',
  'documents-rule',
  'documents-trash',
  'rules',
  'trash',
  'inbox',
  'tasks',
  'tasks-reports',
  'catalog',
  'finance',
  'finance-cash',
  'finance-bank',
  'finance-debts',
  'finance-closing',
  'finance-tax',
  'finance-reports',
  'finance-statutory',
  'finance-settings',
];

// Mục menu hiện khi người dùng có MỘT trong các quyền (lấy từ /me); `platformOnly` chỉ cho quản trị nền tảng
interface AccessGate {
  permissions?: string[];
  platformOnly?: boolean;
  /** Chỉ hiện khi có quyền ở phạm vi dept/org (phạm vi own thì ẩn mục và chặn cả đường dẫn) */
  wide?: boolean;
  /** Phải có đủ mọi quyền trong `permissions` thay vì một trong số đó */
  requireAll?: boolean;
  /** Ngoài điều kiện của `permissions`, phải có thêm ít nhất một quyền trong danh sách này */
  anyOf?: string[];
}

export interface SidebarItemWithAccess extends Omit<SidebarItemType, 'subItems'>, AccessGate {}

export interface SidebarSectionWithAccess extends Omit<SidebarSectionType, 'items'> {
  items: SidebarItemWithAccess[];
}

export interface Access {
  canAny: (codes: string[]) => boolean;
  isPlatformAdmin: boolean;
  scopeOf?: (code: string) => string | null;
}

const isWideScope = (scope: string | null | undefined) => scope === 'dept' || scope === 'org';

export const isSidebarItemAllowed = (gate: AccessGate, access: Access) => {
  if (gate.platformOnly) return access.isPlatformAdmin;
  if (!gate.permissions) return true;
  const holds = (code: string) =>
    gate.wide ? isWideScope(access.scopeOf?.(code)) : access.canAny([code]);
  const passesBase = gate.requireAll ? gate.permissions.every(holds) : gate.permissions.some(holds);
  return passesBase && (!gate.anyOf || gate.anyOf.some(holds));
};

export const rawSidebarSections: SidebarSectionWithAccess[] = [
  {
    items: [
      {
        id: 'dashboard',
        label: 'Tổng quan',
        icon: React.createElement(LayoutDashboard, { size: 18 }),
        href: '/app/dashboard',
        permissions: ['dashboard:read'],
      },
      {
        id: 'live-map',
        label: 'Bản đồ trực tiếp',
        icon: React.createElement(Compass, { size: 18 }),
        href: '/app/live-map',
        permissions: ['live_map:read'],
      },
    ],
  },
  {
    title: 'Công việc',
    items: [
      {
        id: 'tasks',
        label: 'Công việc',
        icon: React.createElement(ClipboardCheck, { size: 18 }),
        href: '/app/tasks',
        permissions: ['staff_task:read'],
      },
      {
        id: 'tasks-reports',
        label: 'Thống kê công việc',
        icon: React.createElement(BarChart3, { size: 18 }),
        href: '/app/tasks/reports',
        permissions: ['staff_task:view_report'],
        wide: true,
      },
      {
        id: 'suggestions',
        label: 'Đề xuất',
        icon: React.createElement(MessageSquarePlus, { size: 18 }),
        href: '/app/suggestions',
        permissions: ['suggestion:read'],
      },
    ],
  },
  {
    title: 'Chấm công',
    items: [
      {
        id: 'attendances',
        label: 'Chấm công',
        icon: React.createElement(CalendarCheck, { size: 18 }),
        href: '/app/attendances',
        permissions: ['attendance:read'],
      },
      {
        id: 'attendances-payroll',
        label: 'Lịch sử chấm công',
        icon: React.createElement(History, { size: 18 }),
        href: '/app/attendances/payroll',
        permissions: ['attendance:read'],
      },
      {
        id: 'attendances-roster',
        label: 'Lịch làm việc',
        icon: React.createElement(CalendarDays, { size: 18 }),
        href: '/app/attendances/roster',
        permissions: ['attendance_report:read'],
      },
      {
        id: 'leave-request',
        label: 'Nghỉ phép',
        icon: React.createElement(FileText, { size: 18 }),
        href: '/app/leave-requests',
        permissions: ['leave_request:read'],
      },
      {
        id: 'attendances-adjustments',
        label: 'Khiếu nại',
        icon: React.createElement(ClockAlert, { size: 18 }),
        href: '/app/attendances/adjustments',
        permissions: ['attendance_request:read'],
      },
    ],
  },
  {
    title: 'Tổ chức',
    items: [
      {
        id: 'employees-root',
        label: 'Nhân sự',
        icon: React.createElement(Users, { size: 18 }),
        href: '/app/employees',
        permissions: ['user:read'],
        wide: true,
      },
      {
        id: 'departments',
        label: 'Phòng ban',
        icon: React.createElement(Building2, { size: 18 }),
        href: '/app/departments',
        permissions: ['department:read'],
      },
      {
        id: 'access-roles',
        label: 'Vai trò & quyền',
        icon: React.createElement(ShieldCheck, { size: 18 }),
        href: '/app/access/roles',
        permissions: ['role:read'],
      },
    ],
  },
  {
    title: 'Kinh doanh',
    items: [
      {
        id: 'projects',
        label: 'Dự án',
        icon: React.createElement(FolderKanban, { size: 18 }),
        href: '/app/projects',
        permissions: ['project:read'],
      },
      {
        id: 'quotations',
        label: 'Duyệt báo giá',
        icon: React.createElement(FileText, { size: 18 }),
        href: '/app/quotations',
        permissions: ['quotation:approve'],
      },
      {
        id: 'customers',
        label: 'Khách hàng',
        icon: React.createElement(Building2, { size: 18 }),
        href: '/app/customers',
        permissions: ['customer:read'],
      },
      {
        id: 'providers',
        label: 'Nhà cung cấp',
        icon: React.createElement(Handshake, { size: 18 }),
        href: '/app/customers/providers',
        permissions: ['customer_provider:read'],
      },
    ],
  },
  {
    title: 'Vật tư',
    items: [
      {
        id: 'warehouse',
        label: 'Quản lý kho',
        icon: React.createElement(Warehouse, { size: 18 }),
        href: '/app/warehouse',
        permissions: ['warehouse_item:read', 'warehouse_receipt:read', 'offcut:read', 'glass_order:read', 'warehouse_supplier:read'],
      },
      {
        id: 'catalog',
        label: 'Danh mục vật tư',
        icon: React.createElement(Boxes, { size: 18 }),
        href: '/app/projects/configuration',
        permissions: ['catalog:read'],
      },
    ],
  },
  {
    title: 'Tài chính - Kế toán',
    items: [
      {
        id: 'finance',
        label: 'Tổng quan',
        icon: React.createElement(LayoutDashboard, { size: 18 }),
        href: '/app/finance',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-cash',
        label: 'Tiền mặt',
        icon: React.createElement(Wallet, { size: 18 }),
        href: '/app/finance/cash',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-bank',
        label: 'Ngân hàng',
        icon: React.createElement(Building2, { size: 18 }),
        href: '/app/finance/bank',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-debts',
        label: 'Công nợ',
        icon: React.createElement(ArrowLeftRight, { size: 18 }),
        href: '/app/finance/debts',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-closing',
        label: 'Tổng hợp & khóa sổ',
        icon: React.createElement(BookOpenCheck, { size: 18 }),
        href: '/app/finance/closing',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-tax',
        label: 'Thuế & hóa đơn',
        icon: React.createElement(FileSpreadsheet, { size: 18 }),
        href: '/app/finance/tax',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-reports',
        label: 'Báo cáo',
        icon: React.createElement(BarChart3, { size: 18 }),
        href: '/app/finance/reports',
        permissions: ['finance:read'],
      },
      {
        id: 'finance-statutory',
        label: 'BCTC & kê khai thuế',
        icon: React.createElement(Landmark, { size: 18 }),
        href: '/app/finance/statutory',
        permissions: ['finance:read', 'finance_statutory:read'],
        requireAll: true,
      },
      {
        id: 'finance-settings',
        label: 'Thiết lập',
        icon: React.createElement(Settings, { size: 18 }),
        href: '/app/finance/settings',
        permissions: ['finance:read'],
        anyOf: ['finance_setting:manage', 'finance_asset:manage'],
        requireAll: true,
      },
    ],
  },
  {
    title: 'Tài liệu',
    items: [
      {
        id: 'documents-my',
        label: 'Tài liệu của tôi',
        icon: React.createElement(Folder, { size: 18 }),
        href: '/app/documents?tab=my',
        permissions: ['document:read'],
      },
      {
        id: 'documents-shared',
        label: 'Được chia sẻ',
        icon: React.createElement(Share2, { size: 18 }),
        href: '/app/inbox',
        permissions: ['document:read'],
      },
      {
        id: 'documents-rule',
        label: 'Tài liệu ban hành',
        icon: React.createElement(ScrollText, { size: 18 }),
        href: '/app/rules',
        permissions: ['rule:read'],
      },
      {
        id: 'documents-trash',
        label: 'Thùng rác',
        icon: React.createElement(Trash2, { size: 18 }),
        href: '/app/trash',
        permissions: ['trash:read'],
      },
    ],
  },
];

export function getSidebarSections(access: Access): SidebarSectionType[] {
  return rawSidebarSections
    .map((section) => {
      const items = section.items.filter((item) => isSidebarItemAllowed(item, access));
      return { ...section, items } as SidebarSectionType;
    })
    .filter((section) => section.items.length > 0);
}

// Đường dẫn có trong menu mà người dùng không đủ quyền -> false; đường dẫn ngoài menu -> true
export function isRouteAllowed(path: string, access: Access): boolean {
  if (path === '/app' || path === '/app/') return true;
  let matched = false;
  let allowed = false;
  for (const section of rawSidebarSections) {
    for (const item of section.items) {
      if (item.href === path) {
        matched = true;
        allowed = allowed || isSidebarItemAllowed(item, access);
      }
    }
  }
  return !matched || allowed;
}

// Mục đang mở theo đường dẫn: khớp tiền tố dài nhất (vd /app/projects/configuration thắng /app/projects)
export function getActiveItemId(path: string): string | undefined {
  let best: { id: string; len: number } | undefined;
  for (const section of rawSidebarSections) {
    for (const item of section.items) {
      const base = item.href?.split('?')[0];
      if (!base) continue;
      if ((path === base || path.startsWith(`${base}/`)) && (!best || base.length > best.len)) best = { id: item.id, len: base.length };
    }
  }
  return best?.id;
}
