// Dữ liệu giả cho wireframe khu /platform, không gọi API.
import { Building2, KeyRound, LayoutGrid, Newspaper, Package, Smartphone, Users } from 'lucide-react';

export type ScreenId = 'overview' | 'orgs' | 'org' | 'users' | 'plans' | 'permissions' | 'versions' | 'news';

export const NAV = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'orgs', label: 'Doanh nghiệp', icon: Building2, badge: 3 },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'plans', label: 'Gói dịch vụ', icon: Package },
  { id: 'permissions', label: 'Danh mục quyền', icon: KeyRound },
  { id: 'versions', label: 'Phiên bản ứng dụng', icon: Smartphone },
  { id: 'news', label: 'Tin tức', icon: Newspaper },
] as const;

export const HEADINGS: Record<ScreenId, { eyebrow: string; title: string; description: string; action?: string; secondary?: string }> = {
  overview: { eyebrow: 'Tổng quan', title: 'Chào buổi chiều, Quản trị', description: '3 doanh nghiệp sắp hết hạn dùng thử trong 7 ngày tới.', action: 'Thêm doanh nghiệp', secondary: 'Tùy chỉnh' },
  orgs: { eyebrow: 'Khách hàng nền tảng', title: 'Doanh nghiệp', description: '48 doanh nghiệp · 31 trả phí · 9 dùng thử', action: 'Thêm doanh nghiệp' },
  org: { eyebrow: 'Doanh nghiệp', title: 'Công ty TNHH Xây dựng Cường Thịnh', description: 'cuongthinh · Hoạt động · tạo ngày 12/03/2026', action: 'Đổi gói' },
  users: { eyebrow: 'Toàn nền tảng', title: 'Người dùng', description: 'Tìm người dùng của mọi doanh nghiệp.' },
  plans: { eyebrow: 'Doanh thu', title: 'Gói dịch vụ', description: 'Bảng giá và doanh nghiệp đang dùng từng gói.', action: 'Thêm gói', secondary: 'Dùng thử' },
  permissions: { eyebrow: 'Hệ thống', title: 'Danh mục quyền', description: 'Quyền theo phân hệ và phạm vi.' },
  versions: { eyebrow: 'Ứng dụng', title: 'Phiên bản ứng dụng', description: 'Bản phát hành cho Android và iOS.', action: 'Phát hành' },
  news: { eyebrow: 'Nội dung', title: 'Tin tức', description: 'Bài viết hiển thị trên trang công khai.', action: 'Viết bài' },
};

export const KPIS: Partial<Record<ScreenId, { label: string; value: string; unit: string; delta: string }[]>> = {
  overview: [
    { label: 'Doanh nghiệp', value: '48', unit: 'đang quản lý', delta: '+6 tháng này' },
    { label: 'Người dùng', value: '1.284', unit: 'tài khoản', delta: '+9%' },
    { label: 'Đang trả phí', value: '31', unit: 'doanh nghiệp', delta: '+2' },
    { label: 'Đang dùng thử', value: '9', unit: 'doanh nghiệp', delta: '+4' },
  ],
  plans: [
    { label: 'Gói đang bán', value: '4', unit: 'gói combo', delta: '0' },
    { label: 'Gói lẻ', value: '10', unit: 'phân hệ', delta: '0' },
    { label: 'Đăng ký trả phí', value: '31', unit: 'doanh nghiệp', delta: '+2' },
    { label: 'Sắp hết hạn', value: '5', unit: 'trong 30 ngày', delta: '+1' },
  ],
};

export const ALERTS = [
  { text: '3 doanh nghiệp hết hạn dùng thử trong 7 ngày', link: 'Xem' },
  { text: '2 gói trả phí đã quá hạn', link: 'Xử lý' },
  { text: '1 doanh nghiệp đang ngưng hoạt động', link: 'Mở' },
  { text: '4 doanh nghiệp chạm giới hạn người dùng', link: 'Xem gói' },
];

export const LISTS: Partial<Record<ScreenId, { tabs: string[]; search: string; rows: { title: string; sub: string; tag: string }[]; rail?: { percent: number; label: string; groups: [string, string][]; next: string; cta: string } }>> = {
  orgs: {
    tabs: ['Tất cả', 'Trả phí', 'Dùng thử', 'Ngưng'],
    search: 'Tên hoặc mã doanh nghiệp',
    rows: [
      { title: 'Công ty TNHH Xây dựng Cường Thịnh', sub: 'cuongthinh · 42 người dùng · 12/03/2026', tag: 'Doanh nghiệp' },
      { title: 'Nhôm kính An Phát', sub: 'anphat · 18 người dùng · 02/05/2026', tag: 'Dùng thử' },
      { title: 'Công ty Cổ phần Nội thất Thương mại Dịch vụ Phương Đông Sài Gòn', sub: 'phuongdong · 120 người dùng · 20/01/2026', tag: 'Chuyên nghiệp' },
      { title: 'Cơ khí Minh Long', sub: 'minhlong · 7 người dùng · 30/11/2026', tag: 'Cơ bản' },
      { title: 'Công ty Demo B', sub: 'demo_b · 1 người dùng · 25/12/2026', tag: 'Ngưng' },
    ],
    rail: { percent: 65, label: 'đang trả phí', groups: [['Chuyên nghiệp', '12'], ['Doanh nghiệp', '8'], ['Cơ bản', '11'], ['Dùng thử', '9']], next: 'Nhôm kính An Phát hết dùng thử sau 2 ngày', cta: 'Mở doanh nghiệp' },
  },
  users: {
    tabs: ['Tất cả', 'Quản trị', 'Đã khoá'],
    search: 'Họ tên, email, số điện thoại',
    rows: [
      { title: 'Nguyễn Văn An', sub: 'an@cuongthinh.vn · Cường Thịnh', tag: 'Quản trị viên' },
      { title: 'Trần Thị Bình', sub: 'binh@anphat.vn · An Phát', tag: 'Kinh doanh' },
      { title: 'Lê Hoàng Cường', sub: 'cuong@minhlong.vn · Minh Long', tag: 'Kế toán' },
    ],
  },
  permissions: {
    tabs: ['Theo phân hệ', 'Chỉ nền tảng'],
    search: 'Mã hoặc tên quyền',
    rows: [
      { title: 'Xem người dùng', sub: 'user:read · Nhân sự', tag: 'own · dept · org' },
      { title: 'Xuất khách hàng', sub: 'customer:export · Kinh doanh', tag: 'org' },
      { title: 'Xem chéo doanh nghiệp', sub: 'cross_org:read · Nền tảng', tag: 'platform' },
    ],
  },
  versions: {
    tabs: ['Tất cả', 'Android', 'iOS'],
    search: 'Số phiên bản',
    rows: [
      { title: '2.4.0', sub: 'Android · 20/12/2026', tag: 'Đang phát hành' },
      { title: '2.3.2', sub: 'iOS · 02/12/2026', tag: 'Bắt buộc' },
    ],
  },
  news: {
    tabs: ['Tất cả', 'Đã đăng', 'Nháp'],
    search: 'Tiêu đề bài viết',
    rows: [
      { title: 'Cập nhật tính năng tính cửa tháng 12', sub: '18/12/2026 · 4 bình luận', tag: 'Đã đăng' },
      { title: 'Hướng dẫn chấm công trên điện thoại', sub: 'Chưa đăng', tag: 'Nháp' },
    ],
  },
};

// Ghi chú dưới mỗi màn: dữ liệu lấy từ đâu, phần nào cần làm thêm
export const NOTES: Record<ScreenId, string[]> = {
  overview: [
    'Màn MỚI (hiện /platform là danh sách doanh nghiệp; danh sách chuyển sang mục "Doanh nghiệp").',
    'Thẻ số liệu, cảnh báo hết hạn, biểu đồ doanh nghiệp mới: tính được từ GET /platform/organizations.',
    'Cần API mới: biểu đồ người dùng theo tháng, cảnh báo chạm giới hạn, gói quá hạn (chưa kiểm API có trả không).',
  ],
  orgs: ['Tab lọc và cột bên phải tính từ dữ liệu danh sách hiện có.', 'Chưa có API tạo doanh nghiệp ở /platform: nút "Thêm doanh nghiệp" cần làm thêm hoặc bỏ.'],
  org: ['Giữ 4 tab hiện có (Tổng quan, Người dùng, Vai trò, Nhật ký).', 'Trợ lý AI và gói dịch vụ nằm ở tab Tổng quan như hiện tại.'],
  users: ['Dùng GET /platform/users, giữ phân trang "Xem thêm".', 'Tab "Quản trị / Đã khoá" cần thêm tham số lọc ở API.'],
  plans: ['3 tab hiện có giữ nguyên; thêm hàng thẻ số liệu và 2 biểu đồ.', 'Doanh thu theo tháng chưa có dữ liệu nên chỉ vẽ số đăng ký.'],
  permissions: ['Khung danh sách chung, không cột bên phải.'],
  versions: ['Khung danh sách chung, bấm dòng mở drawer như hiện tại.'],
  news: ['Khung danh sách chung, soạn bài vẫn là trang riêng.'],
};

export const LEGENDS: Record<'conversion' | 'assistant' | 'plans', [string, string][]> = {
  conversion: [['Trả phí', '31'], ['Dùng thử', '9'], ['Chưa có gói', '8']],
  assistant: [['Câu hỏi', '380'], ['Hạn mức', '1.000']],
  plans: [['Chuyên nghiệp', '12'], ['Cơ bản', '11'], ['Doanh nghiệp', '8']],
};

export const ORG_USAGE = [
  { label: 'Người dùng 42/50', width: '84%' },
  { label: 'Dung lượng 6/20 GB', width: '30%' },
  { label: 'Dự án 18/100', width: '18%' },
];

export const PLAN_BARS = [50, 62, 70, 55, 82, 95];

export const PLAN_ROWS = [
  { title: 'Cơ bản', sub: '10 người dùng · 11 doanh nghiệp', tag: 'Đang bán' },
  { title: 'Chuyên nghiệp', sub: '50 người dùng · 12 doanh nghiệp', tag: 'Đang bán' },
  { title: 'Doanh nghiệp', sub: 'Không giới hạn · 8 doanh nghiệp', tag: 'Đang bán' },
];
