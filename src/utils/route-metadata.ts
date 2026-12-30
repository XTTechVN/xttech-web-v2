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
  // Route con phải đứng trước '/app/warehouse' (khớp tiền tố)
  '/app/warehouse/stock-report': {
    title: 'Kiểm tra tồn kho',
    subtitle: 'Nhập - xuất - tồn & giá trị kho',
    iconName: 'Warehouse',
  },
  '/app/warehouse/stock-count': {
    title: 'Cân kho hàng loạt',
    subtitle: 'Đếm thực tế, tự lập phiếu chênh lệch',
    iconName: 'Warehouse',
  },
  '/app/warehouse': {
    title: 'Quản lý kho',
    subtitle: 'Vật tư, tồn kho & xuất nhập',
    iconName: 'Warehouse',
  },
  // Route con tài chính phải đứng trước '/app/finance': getRouteMetadata lấy tiền tố khớp đầu tiên
  '/app/finance/cash': {
    title: 'Tiền mặt',
    subtitle: 'Phiếu thu chi, sổ quỹ & kiểm kê quỹ',
    iconName: 'Landmark',
  },
  '/app/finance/bank': {
    title: 'Ngân hàng',
    subtitle: 'Báo có, ủy nhiệm chi & sổ tiền gửi',
    iconName: 'Landmark',
  },
  '/app/finance/debts': {
    title: 'Công nợ',
    subtitle: 'Phải thu, phải trả, tạm ứng & hàng chờ',
    iconName: 'Landmark',
  },
  '/app/finance/closing': {
    title: 'Tổng hợp & khóa sổ',
    subtitle: 'Chứng từ tổng hợp, kết chuyển & khóa kỳ',
    iconName: 'Landmark',
  },
  '/app/finance/tax': {
    title: 'Thuế & hóa đơn',
    subtitle: 'Hóa đơn điện tử, bảng kê GTGT & chi phí B4',
    iconName: 'Landmark',
  },
  '/app/finance/reports': {
    title: 'Báo cáo tài chính',
    subtitle: 'Lãi lỗ công trình, sổ cái & dòng tiền',
    iconName: 'Landmark',
  },
  '/app/finance/statutory': {
    title: 'BCTC & kê khai thuế',
    subtitle: 'Tờ khai, BCTC & đối chiếu chéo',
    iconName: 'Landmark',
  },
  '/app/finance/settings': {
    title: 'Thiết lập kế toán',
    subtitle: 'Chế độ kế toán, tài khoản & danh mục',
    iconName: 'Landmark',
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
  '/app/organization': {
    title: 'Thông tin doanh nghiệp',
    subtitle: 'Thông tin in trên báo giá, hợp đồng, phiếu sản xuất',
    iconName: 'Building2',
  },
  '/app/subscription': {
    title: 'Gói dịch vụ',
    subtitle: 'Gói đăng ký và hạn mức của doanh nghiệp',
    iconName: 'Package',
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
