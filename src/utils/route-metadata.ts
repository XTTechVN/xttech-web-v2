export interface RouteMeta {
  title: string;
  subtitle?: string;
  iconName?: string;
}

export const ROUTE_METADATA_MAP: Record<string, RouteMeta> = {
  '/app/dashboard': {
    title: 'Tổng quan hệ thống',
    subtitle: 'XTTech Management',
    iconName: 'LayoutDashboard',
  },
  '/app/live-map': {
    title: 'Bản đồ trực tiếp',
    subtitle: 'Định vị & Giám sát nhân sự',
    iconName: 'Compass',
  },
  '/app/attendances': {
    title: 'Chấm công & Điểm danh',
    subtitle: 'Quản lý vào / ra ca làm việc',
    iconName: 'CalendarCheck',
  },
  '/app/leave-requests': {
    title: 'Đơn xin nghỉ phép',
    subtitle: 'Tạo và duyệt đơn nghỉ',
    iconName: 'CalendarOff',
  },
  '/app/employees': {
    title: 'Nhân sự',
    subtitle: 'Nhân viên, phòng ban & vai trò',
    iconName: 'Users',
  },
  '/app/departments': {
    title: 'Phòng ban & Cơ cấu',
    subtitle: 'Quản lý phòng ban tổ chức',
    iconName: 'Building2',
  },
  '/app/shifts': {
    title: 'Ca làm việc',
    subtitle: 'Lịch trình & Khung giờ ca',
    iconName: 'Clock',
  },
  '/app/projects': {
    title: 'Dự án',
    subtitle: 'Tiến độ & Nhiệm vụ công việc',
    iconName: 'FolderKanban',
  },
  '/app/warehouse': {
    title: 'Quản lý kho',
    subtitle: 'Vật tư, tồn kho & xuất nhập',
    iconName: 'Warehouse',
  },
  '/app/finance': {
    title: 'Tài chính - Kế toán',
    subtitle: 'Quản lý quỹ, ngân hàng, hóa đơn & báo cáo tài chính',
    iconName: 'Landmark',
  },
  '/app/projects/configuration': {
    title: 'Cấu hình dự án',
    subtitle: 'Thiết lập danh mục nhôm kính và phụ kiện',
    iconName: 'SlidersHorizontal',
  },

  '/app/customers': {
    title: 'Quản lý khách hàng',
    subtitle: 'Thông tin đối tác & Khách hàng',
    iconName: 'Users',
  },
  '/app/suggestions': {
    title: 'Góp ý & Khiếu nại',
    subtitle: 'Đóng góp ý kiến cải tiến hệ thống',
    iconName: 'MessageSquarePlus',
  },
  '/platform/news': {
    title: 'Quản trị tin tức',
    subtitle: 'Bài viết, sự kiện & bình luận công khai',
    iconName: 'Newspaper',
  },
  '/platform/app-versions': {
    title: 'Cập nhật ứng dụng',
    subtitle: 'Thông tin phiên bản & Phát hành',
    iconName: 'Smartphone',
  },
  '/app/access/roles': {
    title: 'Vai trò & quyền',
    subtitle: 'Tạo vai trò và chọn quyền cho vai trò',
    iconName: 'ShieldCheck',
  },
  '/app/profile': {
    title: 'Hồ sơ cá nhân',
    subtitle: 'Thông tin tài khoản của bạn',
    iconName: 'UserCircle',
  },
};

/**
 * Tìm kiếm metadata của trang theo đường dẫn (pathname).
 * Hỗ trợ khớp chính xác hoặc khớp tiền tố (ví dụ: /app/employees/123 -> Nhân sự).
 */
export function getRouteMetadata(pathname: string): RouteMeta {
  // 1. Khớp chính xác
  if (ROUTE_METADATA_MAP[pathname]) {
    return ROUTE_METADATA_MAP[pathname];
  }

  // 2. Khớp tiền tố (Prefix match)
  const matchingKey = Object.keys(ROUTE_METADATA_MAP).find(
    (key) => key !== '/app' && pathname.startsWith(key)
  );

  if (matchingKey && ROUTE_METADATA_MAP[matchingKey]) {
    return ROUTE_METADATA_MAP[matchingKey];
  }

  // 3. Fallback mặc định
  return {
    title: 'Đang tải dữ liệu',
    subtitle: 'Vui lòng chờ trong giây lát...',
    iconName: 'Loader2',
  };
}
