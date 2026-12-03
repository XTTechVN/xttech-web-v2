// Dữ liệu mẫu cho bản mockup bảng giá XT Tech (theo file "Setup bảng giá"): chưa có API, chỉ sống trong bộ nhớ của trang.
export type TierId = 'cu' | 'ag' | 'au' | 'pt';
export type Cycle = 'm' | 'y1' | 'y2' | 'y3';
export type Money = Record<Cycle, number>;

export const CYCLES: { value: Cycle; label: string; months: number; off: string }[] = [
  { value: 'm', label: 'Theo tháng', months: 1, off: '' },
  { value: 'y1', label: '1 năm', months: 12, off: 'giảm 16,7 %' },
  { value: 'y2', label: '2 năm', months: 24, off: 'giảm 24 %' },
  { value: 'y3', label: '3 năm', months: 36, off: 'giảm 30 %' },
];

// 10 phân hệ, thứ tự cố định: limits của gói và giá lẻ đều đánh theo chỉ số này
export const MODULES: { key: string; label: string; weight: number; note: string }[] = [
  { key: 'hr', label: 'Nhân sự (nền tảng)', weight: 15, note: 'Phân hệ gốc cho nhóm nhân sự' },
  { key: 'project', label: 'Dự án / Công trình (ngành nhôm)', weight: 20, note: 'Ẩn ở mảng sản xuất chung' },
  { key: 'task', label: 'Công việc & Giao việc', weight: 10, note: 'Độc lập' },
  { key: 'customer', label: 'Khách hàng & Đối tác', weight: 10, note: 'Độc lập' },
  { key: 'doc', label: 'Cơ chế & Tài liệu', weight: 15, note: 'Tính theo GB lưu trữ' },
  { key: 'attendance', label: 'Chấm công / Đơn từ / Sáng kiến', weight: 5, note: 'Bắt buộc có Nhân sự' },
  { key: 'map', label: 'Bản đồ trực tiếp', weight: 5, note: 'Bắt buộc có Nhân sự' },
  { key: 'news', label: 'Quản trị tin tức', weight: 0, note: 'Mở miễn phí khi mua từ 1 phân hệ' },
  { key: 'chat', label: 'Nhắn tin', weight: 5, note: 'Độc lập' },
  { key: 'accounting', label: 'Kế toán (nội bộ)', weight: 15, note: 'Tích chọn thuế: có phụ thu theo gói' },
];

export interface PlanCaps {
  users: number | null; // null = không giới hạn
  projects: number | null;
  storageGb: number | null;
}

export interface Plan {
  id: number;
  tier: TierId;
  name: string;
  description: string;
  price: Money; // giá trọn bộ; 0 = miễn phí
  firstMonthOff: number; // % giảm khi mua tháng đầu
  taxSurcharge: Money | null; // phụ thu kế toán có thuế
  caps: PlanCaps; // hạn mức dạng số, để so với mức dùng
  limits: string[]; // hạn mức hiển thị theo từng phân hệ
  active: boolean;
}

const k = (n: number) => n * 1000;
const money = (m: number, y1: number, y2: number, y3: number): Money => ({ m: k(m), y1: k(y1), y2: k(y2), y3: k(y3) });
const FREE = 'Không giới hạn';
const BY_HR = 'Theo số nhân sự';

export const SAMPLE_PLANS: Plan[] = [
  {
    id: 1,
    tier: 'cu',
    name: 'Cu (Miễn phí)',
    description: 'Dùng thử, giới hạn nhỏ.',
    price: money(0, 0, 0, 0),
    firstMonthOff: 0,
    taxSurcharge: null,
    caps: { users: 3, projects: 2, storageGb: 2 },
    limits: ['Tối đa 3 người', 'Tối đa 2 dự án', 'Tối đa 30 việc', 'Tối đa 20 KH/đối tác', 'Tối đa 2 GB', BY_HR, BY_HR, FREE, 'Tối đa 3 nhóm, 5 phiên/khách', 'Tối đa 50 chứng từ'],
    active: true,
  },
  {
    id: 2,
    tier: 'ag',
    name: 'Ag (Starter)',
    description: 'Xưởng nhỏ mới số hóa quy trình.',
    price: money(490, 4900, 8900, 12300),
    firstMonthOff: 10,
    taxSurcharge: money(99, 990, 1810, 2500),
    caps: { users: 6, projects: 5, storageGb: 50 },
    limits: ['Tối đa 6 người', 'Tối đa 5 dự án / tháng', 'Tối đa 100 việc / tháng', 'Tối đa 300 KH/đối tác', 'Tối đa 50 GB', BY_HR, BY_HR, FREE, 'Tối đa 15 nhóm, 50 phiên/khách / tháng', 'Tối đa 100 chứng từ / tháng'],
    active: true,
  },
  {
    id: 3,
    tier: 'au',
    name: 'Au (Pro)',
    description: 'Doanh nghiệp vừa, nhiều bộ phận cùng làm.',
    price: money(1190, 11900, 21600, 29900),
    firstMonthOff: 15,
    taxSurcharge: money(199, 1990, 3630, 5010),
    caps: { users: 15, projects: 10, storageGb: 100 },
    limits: ['Tối đa 15 người', 'Tối đa 10 dự án / tháng', 'Tối đa 200 việc / tháng', 'Tối đa 1.500 KH/đối tác', 'Tối đa 100 GB', BY_HR, BY_HR, FREE, 'Tối đa 20 nhóm, 100 phiên/khách / tháng', 'Tối đa 200 chứng từ / tháng'],
    active: true,
  },
  {
    id: 4,
    tier: 'pt',
    name: 'Pt (Cao nhất)',
    description: 'Không giới hạn, lưu trữ tới 1.000 GB.',
    price: money(2890, 28900, 52500, 72900),
    firstMonthOff: 20,
    taxSurcharge: money(0, 0, 0, 0),
    caps: { users: null, projects: null, storageGb: 1000 },
    limits: [FREE, FREE, FREE, FREE, 'Tối đa 1.000 GB', FREE, FREE, FREE, FREE, FREE],
    active: true,
  },
];

// Giá lẻ từng phân hệ (null = tặng kèm), theo hạng gói bán lẻ và chu kỳ, cùng thứ tự MODULES
const row = (...v: (number | null)[]) => v.map((x) => (x === null ? null : k(x)));
export const RETAIL_TIERS = ['ag', 'au', 'pt'] as const;
export const RETAIL: Record<(typeof RETAIL_TIERS)[number], Record<Cycle, (number | null)[]>> = {
  ag: {
    m: row(95, 129, 65, 65, 95, 35, 35, null, 35, 95),
    y1: row(950, 1290, 650, 650, 950, 350, 350, null, 350, 950),
    y2: row(1730, 2350, 1190, 1190, 1730, 640, 640, null, 640, 1730),
    y3: row(2390, 3250, 1640, 1640, 2390, 880, 880, null, 880, 2390),
  },
  au: {
    m: row(230, 310, 155, 155, 230, 80, 80, null, 80, 230),
    y1: row(2300, 3100, 1550, 1550, 2300, 800, 800, null, 800, 2300),
    y2: row(4200, 5650, 2830, 2830, 4200, 1460, 1460, null, 1460, 4200),
    y3: row(5800, 7810, 3910, 3910, 5800, 2020, 2020, null, 2020, 5800),
  },
  pt: {
    m: row(560, 750, 375, 375, 560, 190, 190, null, 190, 560),
    y1: row(5600, 7500, 3750, 3750, 5600, 1900, 1900, null, 1900, 5600),
    y2: row(10210, 13680, 6840, 6840, 10210, 3470, 3470, null, 3470, 10210),
    y3: row(14110, 18900, 9450, 9450, 14110, 4790, 4790, null, 4790, 14110),
  },
};

// Mua thêm theo tháng, dùng chung mọi hạng gói
export const ADDONS: { label: string; unit: string; price: number; effect: string }[] = [
  { label: 'Nhân sự', unit: 'Thêm +3 nhân sự', price: k(99), effect: 'Xưởng tăng vài thợ hay nhân viên thì mua thêm; đông người sẽ chuyển sang gói lớn hơn.' },
  { label: 'Dự án / Công trình (ngành nhôm)', unit: 'Thêm +5 dự án / tháng', price: k(99), effect: 'Phù hợp lúc cao điểm nhận thêm vài công trình nhỏ.' },
  { label: 'Công việc & Giao việc', unit: 'Thêm +100 việc / tháng', price: k(49), effect: 'Chặn tình trạng giao việc dày đặc nhưng vẫn giữ nhịp dùng.' },
  { label: 'Khách hàng & Đối tác', unit: 'Thêm +50 KH/đối tác', price: k(49), effect: 'Mở rộng danh sách khách hàng mà chưa cần đổi gói.' },
  { label: 'Cơ chế & Tài liệu', unit: 'Thêm +10 GB', price: k(79), effect: 'Hợp cho xưởng tải thêm ảnh công trình, file tài liệu.' },
  { label: 'Nhắn tin', unit: 'Thêm +5 nhóm, +15 phiên/khách / tháng', price: k(59), effect: 'Mở rộng kênh trao đổi nội bộ và với khách.' },
  { label: 'Kế toán (thương mại có thuế, sản xuất nội bộ)', unit: 'Thêm +100 chứng từ / tháng', price: k(89), effect: 'Đáp ứng tháng cao điểm phát sinh nhiều phiếu, chứng từ.' },
];

export const limitText = (v: number | null, unit?: string) => (v === null ? 'Không giới hạn' : `${v.toLocaleString('vi-VN')}${unit ? ` ${unit}` : ''}`);
export const priceText = (v: number | null) => (v === null ? 'Tặng kèm' : v === 0 ? 'Miễn phí' : `${v.toLocaleString('vi-VN')} đ`);

export type SubStatus = 'active' | 'expiring' | 'expired';

export interface OrgSubscription {
  orgId: number;
  orgName: string;
  orgCode: string;
  planId: number;
  expiresAt: string; // yyyy-mm-dd
  usage: { users: number; projects: number; storageGb: number };
}

// Trạng thái tính từ ngày hết hạn: quá hạn, hoặc còn tối đa 30 ngày
export const subStatus = (expiresAt: string): SubStatus => {
  const days = (Date.parse(expiresAt) - Date.now()) / 86_400_000;
  return days < 0 ? 'expired' : days <= 30 ? 'expiring' : 'active';
};

export const SUB_STATUS: Record<SubStatus, { label: string; tone: 'green' | 'amber' | 'red' }> = {
  active: { label: 'Còn hạn', tone: 'green' },
  expiring: { label: 'Sắp hết hạn', tone: 'amber' },
  expired: { label: 'Đã hết hạn', tone: 'red' },
};

export const SAMPLE_SUBSCRIPTIONS: OrgSubscription[] = [
  { orgId: 2, orgName: 'Nhôm kính Hoàng Gia', orgCode: 'hoanggia', planId: 3, expiresAt: '2027-03-15', usage: { users: 11, projects: 8, storageGb: 62 } },
  { orgId: 3, orgName: 'Cửa nhôm Việt Phát', orgCode: 'vietphat', planId: 2, expiresAt: '2026-12-10', usage: { users: 6, projects: 4, storageGb: 27 } },
  { orgId: 4, orgName: 'Xưởng cửa Minh Tâm', orgCode: 'minhtam', planId: 1, expiresAt: '2026-11-01', usage: { users: 3, projects: 2, storageGb: 1 } },
  {
    orgId: 5,
    orgName: 'Công ty TNHH Sản xuất và Thương mại Nhôm Kính Xây Dựng Thành Đạt Miền Trung',
    orgCode: 'thanhdat-mien-trung-2026',
    planId: 2,
    expiresAt: '2027-01-20',
    usage: { users: 5, projects: 3, storageGb: 11 },
  },
  { orgId: 6, orgName: 'Alu Home', orgCode: 'aluhome', planId: 4, expiresAt: '2027-02-02', usage: { users: 22, projects: 30, storageGb: 140 } },
];
