// Dữ liệu cho wireframe /platform: chép theo tài khoản demo trên máy (seed). Không gọi API.
import { Building2, KeyRound, LayoutGrid, Newspaper, Package, Smartphone, Users, type LucideIcon } from 'lucide-react';
export const ORGS = [
  { name: 'XTTech (nền tảng)', code: 'system', kind: 'system', plan: '', users: 1 },
  { name: 'Xuân Tiệp Window', code: 'xuan_tiep_window', kind: 'standard', plan: 'Ag (Starter)', users: 1 },
  { name: 'Công ty Demo', code: 'demo', kind: 'standard', plan: 'Cu (Miễn phí)', users: 11 },
];

/** họ tên, email (cũng là tên đăng nhập), doanh nghiệp, vai trò */
export const USERS: [string, string, string, string][] = [
  ['Thợ lắp đặt Demo', 'installer@demo.vn', 'Công ty Demo', 'employee, installer'],
  ['Nhân viên thao tác Demo', 'operator@demo.vn', 'Công ty Demo', 'operator'],
  ['Nhân viên Demo', 'employee@demo.vn', 'Công ty Demo', 'employee'],
  ['Kế toán Demo', 'accountant@demo.vn', 'Công ty Demo', 'accountant, employee'],
  ['Kinh doanh Demo', 'sale@demo.vn', 'Công ty Demo', 'employee, sale'],
  ['Kỹ thuật Demo', 'technician@demo.vn', 'Công ty Demo', 'employee, technician'],
  ['Người chỉ xem Demo', 'viewer@demo.vn', 'Công ty Demo', 'viewer'],
  ['Nhân sự Demo', 'hr@demo.vn', 'Công ty Demo', 'employee, hr'],
  ['Quản trị Demo', 'admin@demo.vn', 'Công ty Demo', 'admin'],
];

/** tên, mô tả, tháng, 1 năm, 2 năm, 3 năm, số người, dự án, lưu trữ, đang dùng */
export const PLANS = [
  ['Cu (Miễn phí)', 'Miễn phí, hạn mức thấp.', 'Miễn phí', 'Miễn phí', 'Miễn phí', 'Miễn phí', '3', '5', '2 GB', '1'],
  ['Ag (Starter)', 'Cho xưởng nhỏ mới bắt đầu.', '490.000 đ', '4.900.000 đ', '8.900.000 đ', '12.300.000 đ', '6', '5', '50 GB', '1'],
  ['Au (Pro)', 'Cho doanh nghiệp vừa, nhiều bộ phận.', '1.190.000 đ', '11.900.000 đ', '21.600.000 đ', '29.900.000 đ', '15', '10', '100 GB', '0'],
  ['Pt (Cao nhất)', 'Không giới hạn người dùng, lưu trữ 1.000 GB.', '2.890.000 đ', '28.900.000 đ', '52.500.000 đ', '72.900.000 đ', 'Không giới hạn', 'Không giới hạn', '1.000 GB', '0'],
];

/** tên, mã, loại, thành viên, quyền */
export const ROLES: [string, string, 'Mẫu' | 'Tuỳ biến', number, number][] = [
  ['Chỉ xem', 'viewer', 'Mẫu', 1, 43],
  ['Nhân viên thao tác', 'operator', 'Mẫu', 1, 78],
  ['Quản trị viên', 'admin', 'Mẫu', 1, 223],
  ['Bảo hành', 'warranty', 'Tuỳ biến', 1, 36],
  ['Kinh doanh', 'sale', 'Tuỳ biến', 1, 109],
  ['Kế toán', 'accountant', 'Tuỳ biến', 1, 118],
  ['Kỹ thuật', 'technician', 'Tuỳ biến', 1, 112],
  ['Nhân sự', 'hr', 'Tuỳ biến', 1, 146],
  ['Nhân viên', 'employee', 'Tuỳ biến', 8, 36],
];

export const MODULES: [string, number][] = [
  ['Điều hành', 3], ['Nhân sự', 27], ['Hệ thống', 15], ['Chấm công', 24], ['Đề xuất', 5], ['Tin nhắn', 5], ['Dự án', 18],
  ['Báo giá', 9], ['Hợp đồng', 6], ['Thanh toán', 3], ['Sản xuất', 12], ['Bàn giao', 5], ['Bảo hành', 7], ['Kho', 20],
];

/** phân hệ, mức mua, giá mỗi tháng, khi nào nên mua, đang bán */
export const ADDONS: [string, string, string, string, boolean][] = [
  ['Nhân sự', '+3 nhân sự', '99.000 đ', 'Khi tuyển thêm vài người.', true],
  ['Dự án', '+5 dự án / tháng', '99.000 đ', 'Khi tháng cao điểm nhiều công trình.', true],
  ['Công việc', '+100 công việc / tháng', '49.000 đ', 'Khi giao nhiều việc hơn hạn mức.', true],
  ['Khách hàng', '+50 khách hàng', '49.000 đ', 'Khi danh sách khách hàng đã đầy.', true],
  ['Tài liệu', '+10 GB lưu trữ', '79.000 đ', 'Khi cần lưu thêm ảnh, tài liệu.', true],
  ['Nhắn tin', '+5 nhóm, +15 phiên khách / tháng', '59.000 đ', 'Khi cần thêm nhóm trò chuyện.', false],
  ['Kế toán', '+100 chứng từ / tháng', '89.000 đ', 'Khi tháng cao điểm nhiều chứng từ.', true],
];

/** phân hệ, tặng kèm, giá 1 năm theo Ag / Au / Pt */
export const RETAIL: [string, string, string, string, string][] = [
  ['Nhân sự', 'Tặng kèm: Chấm công & Đơn từ, Bản đồ, Nhắn tin', '950.000 đ', '2.300.000 đ', '5.600.000 đ'],
  ['Dự án & Báo giá', '', '1.290.000 đ', '3.100.000 đ', '7.500.000 đ'],
  ['Công việc', '', '650.000 đ', '1.550.000 đ', '3.750.000 đ'],
  ['Khách hàng', '', '650.000 đ', '1.550.000 đ', '3.750.000 đ'],
  ['Tài liệu', '', '950.000 đ', '2.300.000 đ', '5.600.000 đ'],
  ['Kế toán', '', '950.000 đ', '2.300.000 đ', '5.600.000 đ'],
];

/** hạn mức, Cu, Ag, Au, Pt */
export const LIMITS = [
  ['Nhân sự', '3 người', '6 người', '15 người', 'Không giới hạn'],
  ['Dự án', '5 dự án', '5 dự án / tháng', '10 dự án / tháng', 'Không giới hạn'],
  ['Công việc', '30 việc', '100 việc / tháng', '200 việc / tháng', 'Không giới hạn'],
  ['Khách hàng', '20 khách hàng', '300 khách hàng', '1.500 khách hàng', 'Không giới hạn'],
  ['Dung lượng lưu trữ', '2 GB', '50 GB', '100 GB', '1.000 GB'],
  ['Chứng từ kế toán', '50 chứng từ', '100 chứng từ / tháng', '200 chứng từ / tháng', 'Không giới hạn'],
  ['Nhắn tin', 'Không giới hạn', 'Không giới hạn', 'Không giới hạn', 'Không giới hạn'],
  ['Chấm công & Đơn từ', 'Theo số nhân sự', 'Theo số nhân sự', 'Theo số nhân sự', 'Theo số nhân sự'],
];

export const AI_GROUPS = [
  'Hồ sơ nhân viên', 'Chấm công, khiếu nại công, đi muộn, về sớm', 'Đơn nghỉ phép', 'Công việc được giao', 'Đề xuất, góp ý', 'Số liệu tổng quan',
  'Khách hàng, đối tác giới thiệu', 'Dự án, công trình', 'Tạo và sửa cửa trong dự án', 'Báo giá', 'Hợp đồng, thu tiền', 'Sản xuất, lắp đặt, nghiệm thu',
  'Bảo hành, sửa chữa', 'Kho, đơn kính', 'Danh mục vật tư', 'Tài chính, thuế',
];

/** Tên, đang dùng / hạn mức, thanh. */
export const LIMIT_ROWS: [string, string, number, boolean?][] = [
  ['Nhân sự', '11 / 3', 100, true], ['Khách hàng', '3 / 20', 15], ['Dự án', '0 / 5', 0],
  ['Công việc', '0 / 30', 0], ['Lưu trữ', '0 / 2 GB', 0], ['Kế toán', '0 / 50', 0],
];

/** tên, hạn mức, giá mỗi tháng, số người tối đa */
export const PLAN_OPTIONS: [string, string, string, number | null][] = [
  ['Cu (Miễn phí)', '3 người · 5 dự án · 2 GB', 'Miễn phí', 3],
  ['Ag (Starter)', '6 người · 5 dự án · 50 GB', '490.000 đ', 6],
  ['Au (Pro)', '15 người · 10 dự án · 100 GB', '1.190.000 đ', 15],
  ['Pt (Cao nhất)', 'Không giới hạn · 1.000 GB', '2.890.000 đ', null],
];

export const VERSIONS: [string, string, string, string, 'Mới nhất' | 'Bắt buộc' | 'Tùy chọn'][] = [
  ['v2.4.5', '245', 'Android', '28/12/2026', 'Mới nhất'],
  ['v2.4.4', '244', 'Android', '02/12/2026', 'Bắt buộc'],
  ['v2.4.0', '240', 'iOS', '15/11/2026', 'Tùy chọn'],
];

export const NEWS: [string, boolean, string, string][] = [
  ['Ra mắt phân hệ kho vật tư với quét mã QR ngay tại công trường', true, '1204', '28/12/2026'],
  ['Hướng dẫn chấm công bằng GPS', true, '860', '20/12/2026'],
  ['Lịch bảo trì tháng 1', false, '0', '19/12/2026'],
];

export const NAV: [string, LucideIcon][] = [
  ['Tổng quan', LayoutGrid], ['Doanh nghiệp', Building2], ['Người dùng', Users], ['Gói dịch vụ', Package],
  ['Danh mục quyền', KeyRound], ['Phiên bản ứng dụng', Smartphone], ['Tin tức', Newspaper],
];
