// Dữ liệu mẫu cho bản mockup quản lý gói: chưa có API, chỉ sống trong bộ nhớ của trang.
export type Limit = number | null; // null = không giới hạn

export interface PlanLimits {
  users: Limit;
  projects: Limit;
  storageGb: Limit;
  roles: Limit;
}

export interface PlanFeatures {
  mobile: boolean;
  excel: boolean;
  gps: boolean;
}

export interface Plan {
  id: number;
  name: string;
  description: string;
  priceMonthly: number;
  limits: PlanLimits;
  features: PlanFeatures;
  active: boolean;
  orgCount: number;
}

export const LIMIT_FIELDS: { key: keyof PlanLimits; label: string; unit: string }[] = [
  { key: 'users', label: 'Người dùng', unit: 'người' },
  { key: 'projects', label: 'Dự án đang chạy', unit: 'dự án' },
  { key: 'storageGb', label: 'Dung lượng lưu trữ', unit: 'GB' },
  { key: 'roles', label: 'Vai trò tùy chỉnh', unit: 'vai trò' },
];

export const FEATURE_FIELDS: { key: keyof PlanFeatures; label: string; hint: string }[] = [
  { key: 'mobile', label: 'Ứng dụng di động', hint: 'Nhân viên dùng app trên điện thoại.' },
  { key: 'excel', label: 'Xuất, nhập Excel', hint: 'Danh mục, báo giá, báo cáo chấm công.' },
  { key: 'gps', label: 'Chấm công định vị', hint: 'Chấm công theo vị trí và camera.' },
];

export const SAMPLE_PLANS: Plan[] = [
  {
    id: 1,
    name: 'Khởi đầu',
    description: 'Xưởng nhỏ mới bắt đầu số hóa quy trình.',
    priceMonthly: 990000,
    limits: { users: 5, projects: 10, storageGb: 5, roles: 2 },
    features: { mobile: false, excel: false, gps: false },
    active: true,
    orgCount: 12,
  },
  {
    id: 2,
    name: 'Tiêu chuẩn',
    description: 'Doanh nghiệp vừa, nhiều bộ phận cùng làm việc.',
    priceMonthly: 2490000,
    limits: { users: 20, projects: 50, storageGb: 30, roles: 6 },
    features: { mobile: true, excel: true, gps: false },
    active: true,
    orgCount: 8,
  },
  {
    id: 3,
    name: 'Chuyên nghiệp',
    description: 'Có đội thi công và lắp đặt ngoài công trình.',
    priceMonthly: 4990000,
    limits: { users: 60, projects: 200, storageGb: 100, roles: 15 },
    features: { mobile: true, excel: true, gps: true },
    active: true,
    orgCount: 3,
  },
  {
    id: 4,
    name: 'Doanh nghiệp',
    description: 'Nhiều chi nhánh, không giới hạn hạn mức.',
    priceMonthly: 9900000,
    limits: { users: null, projects: null, storageGb: 500, roles: null },
    features: { mobile: true, excel: true, gps: true },
    active: false,
    orgCount: 0,
  },
];

export const limitText = (v: Limit, unit?: string) => (v === null ? 'Không giới hạn' : `${v.toLocaleString('vi-VN')}${unit ? ` ${unit}` : ''}`);
export const priceText = (v: number) => `${v.toLocaleString('vi-VN')} đ`;

export type SubStatus = 'active' | 'expiring' | 'expired';

export interface OrgSubscription {
  orgId: number;
  orgName: string;
  orgCode: string;
  planId: number;
  expiresAt: string; // yyyy-mm-dd
  status: SubStatus;
  usage: { users: number; projects: number; storageGb: number };
}

export const SUB_STATUS: Record<SubStatus, { label: string; tone: 'green' | 'amber' | 'red' }> = {
  active: { label: 'Còn hạn', tone: 'green' },
  expiring: { label: 'Sắp hết hạn', tone: 'amber' },
  expired: { label: 'Đã hết hạn', tone: 'red' },
};

export const SAMPLE_SUBSCRIPTIONS: OrgSubscription[] = [
  {
    orgId: 2,
    orgName: 'Nhôm kính Hoàng Gia',
    orgCode: 'hoanggia',
    planId: 3,
    expiresAt: '2027-03-15',
    status: 'active',
    usage: { users: 41, projects: 96, storageGb: 62 },
  },
  {
    orgId: 3,
    orgName: 'Cửa nhôm Việt Phát',
    orgCode: 'vietphat',
    planId: 2,
    expiresAt: '2026-12-10',
    status: 'expiring',
    usage: { users: 19, projects: 44, storageGb: 27 },
  },
  {
    orgId: 4,
    orgName: 'Xưởng cửa Minh Tâm',
    orgCode: 'minhtam',
    planId: 1,
    expiresAt: '2026-11-01',
    status: 'expired',
    usage: { users: 7, projects: 9, storageGb: 3 },
  },
  {
    orgId: 5,
    orgName: 'Công ty TNHH Sản xuất và Thương mại Nhôm Kính Xây Dựng Thành Đạt Miền Trung',
    orgCode: 'thanhdat-mien-trung-2026',
    planId: 2,
    expiresAt: '2027-01-20',
    status: 'active',
    usage: { users: 12, projects: 20, storageGb: 11 },
  },
  {
    orgId: 6,
    orgName: 'Alu Home',
    orgCode: 'aluhome',
    planId: 1,
    expiresAt: '2027-02-02',
    status: 'active',
    usage: { users: 4, projects: 6, storageGb: 2 },
  },
];
