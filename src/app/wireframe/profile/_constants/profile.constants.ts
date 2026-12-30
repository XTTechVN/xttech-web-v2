// Dữ liệu giả cho wireframe trang cá nhân.
import { Download, FileText, LogOut, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';

export type PageId = 'info' | 'security' | 'install';

/** `page`: mở trang con. Không có `page`: mở hộp xác nhận hoặc trang đã có sẵn. */
export type MenuItem = { label: string; icon: LucideIcon; page?: PageId };

export const MENU: { title: string; items: MenuItem[] }[] = [
  {
    title: 'Tài khoản',
    items: [
      { label: 'Hồ sơ cá nhân', icon: UserRound, page: 'info' },
      { label: 'Mật khẩu & Bảo mật', icon: ShieldCheck, page: 'security' },
    ],
  },
  { title: 'Tùy chọn', items: [{ label: 'Cài đặt ứng dụng', icon: Download, page: 'install' }] },
  {
    title: 'Hỗ trợ & Phiên',
    items: [
      { label: 'Chính sách bảo mật', icon: FileText },
      { label: 'Đăng xuất', icon: LogOut },
    ],
  },
];

export const STATS: [value: string, label: string][] = [
  ['—', 'Thâm niên'],
  ['1', 'Chức vụ'],
  ['1', 'Vai trò'],
];

export const PERSONAL: [label: string, value: string | null, full?: boolean][] = [
  ['Họ và tên', 'Quản trị Demo'],
  ['Tên đăng nhập', 'admin@demo.vn'],
  ['Email', 'admin@demo.vn'],
  ['Số điện thoại', null],
  ['Giới tính', null],
  ['Ngày sinh', null],
  ['Địa chỉ', null, true],
];

export const WORK: [label: string, value: string | null][] = [
  ['Chức vụ', 'Nhân viên ban giám đốc · Ban giám đốc'],
  ['Ngày vào làm', null],
  ['Số định danh', null],
];
