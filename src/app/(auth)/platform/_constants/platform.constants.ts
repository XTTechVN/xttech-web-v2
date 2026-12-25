import { Building2, KeyRound, LayoutGrid, Newspaper, Package, Smartphone, Users } from 'lucide-react';

export const PLATFORM_NAV = [
  { href: '/platform', label: 'Tổng quan', icon: LayoutGrid },
  { href: '/platform/organizations', label: 'Doanh nghiệp', icon: Building2 },
  { href: '/platform/users', label: 'Người dùng', icon: Users },
  { href: '/platform/plans', label: 'Gói dịch vụ', icon: Package },
  { href: '/platform/permissions', label: 'Danh mục quyền', icon: KeyRound },
  { href: '/platform/app-versions', label: 'Phiên bản ứng dụng', icon: Smartphone },
  { href: '/platform/news', label: 'Tin tức', icon: Newspaper },
] as const;

// Mã gói miễn phí (FREE_PLAN_CODE ở API): đăng ký hết hạn cũng rơi về gói này
export const FREE_PLAN_CODE = 'cu';

export const ORG_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'paid', label: 'Trả phí' },
  { value: 'trial', label: 'Dùng thử' },
  { value: 'suspended', label: 'Ngưng' },
] as const;

export type OrgTab = (typeof ORG_TABS)[number]['value'];
