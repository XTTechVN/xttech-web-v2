// Bố cục từng trang trong menu /app, để vẽ khung xương đúng hình ngay khi bấm (trước khi trang thật dựng xong).
// title/description phải trùng PageHeading của trang đó, đổi tiêu đề trang thì đổi cả ở đây.
export interface PageShape {
  title: string;
  description: string;
  body: 'table' | 'calendar' | 'map' | 'form' | 'dashboard';
  /** Số thẻ thống kê */
  stats?: number;
  tabs?: boolean;
}

const page = (title: string, description: string, extra: Partial<PageShape> = {}): PageShape => ({ title, description, body: 'table', ...extra });

export const PAGE_SHAPES: Record<string, PageShape> = {
  '/app/dashboard': page('Tổng quan', 'Nhân sự, chấm công, dự án và việc cần xử lý hôm nay.', { body: 'dashboard', stats: 4 }),
  '/app/live-map': page('Bản đồ trực tiếp', 'Vị trí nhân sự đang làm việc, cập nhật theo thời gian thực.', { body: 'map' }),
  '/app/tasks': page('Công việc', 'Giao việc và theo dõi tiến độ, hạn hoàn thành.', { stats: 4, tabs: true }),
  '/app/tasks/reports': page('Thống kê công việc', 'Kết quả của từng nhân viên theo các việc có hạn hoàn thành trong tháng.', { stats: 4 }),
  '/app/suggestions': page('Đề xuất', 'Gửi và xem xét đề xuất, sáng kiến.', { stats: 4, tabs: true }),
  '/app/attendances': page('Chấm công', 'Theo dõi giờ vào ra và xử lý chấm công.', { stats: 4, tabs: true }),
  '/app/attendances/roster': page('Lịch làm việc', 'Lịch ca của phòng ban theo tháng.', { body: 'calendar' }),
  '/app/leave-requests': page('Nghỉ phép', 'Gửi và duyệt đơn nghỉ phép.', { stats: 4, tabs: true }),
  '/app/attendances/adjustments': page('Khiếu nại', 'Gửi và duyệt khiếu nại chỉnh sửa chấm công.', { stats: 4, tabs: true }),
  '/app/attendances/holidays': page('Ngày nghỉ lễ', 'Ngày lễ không bị ghi vắng mặt. Ai đi làm vẫn chấm công bình thường.'),
  '/app/employees': page('Nhân sự', 'Hồ sơ, phòng ban và chức vụ của nhân sự.', { stats: 4 }),
  '/app/organization': page('Thông tin doanh nghiệp', 'Thông tin bên bán in trên báo giá, hợp đồng và phiếu sản xuất.', { body: 'form' }),
  '/app/departments': page('Phòng ban', 'Cơ cấu phòng ban, thành viên và chức vụ.', { stats: 2 }),
  '/app/access/roles': page('Vai trò & quyền', 'Quyền do hệ thống định nghĩa; doanh nghiệp tạo vai trò và chọn quyền cho vai trò.'),
  '/app/subscription': page('Gói dịch vụ', 'Gói đăng ký của doanh nghiệp, hạn mức còn lại và phần đã mua thêm.', { body: 'form', stats: 3 }),
  '/app/projects': page('Dự án', 'Theo dõi dự án và tiến độ.', { stats: 4, tabs: true }),
  '/app/quotations': page('Duyệt báo giá', 'Xem xét và duyệt báo giá của dự án.', { tabs: true }),
  '/app/customers': page('Khách hàng', 'Danh sách và thông tin khách hàng.', { stats: 4 }),
  '/app/customers/providers': page('Nhà cung cấp', 'Danh sách và thông tin nhà cung cấp, đối tác.'),
  '/app/warehouse': page('Quản lý kho', 'Tồn kho, nhập xuất và vật tư.', { stats: 4, tabs: true }),
  '/app/projects/configuration': page('Danh mục vật tư', 'Thương hiệu nhôm, phụ kiện và hệ màu.', { tabs: true }),
  '/app/finance': page('Tổng quan tài chính', 'Số dư Quỹ tiền mặt TK 1111, ngân hàng, kết quả kinh doanh và dự toán thuế TNDN.', { body: 'dashboard', stats: 6 }),
  '/app/finance/cash': page('Quỹ tiền mặt (TK 1111)', 'Phiếu thu/chi tiền mặt và Sổ quỹ S07-DN duy nhất theo TK 1111.', { stats: 3, tabs: true }),
  '/app/finance/bank': page('Ngân hàng', 'Tài khoản ngân hàng công ty, ủy nhiệm chi, báo có và đối chiếu sổ phụ.', { tabs: true }),
  '/app/finance/debts': page('Công nợ & Hàng chờ', 'Tuổi nợ phải thu/phải trả và hàng chờ hạch toán bán tự động từ Dự án/Kho.', { tabs: true }),
  '/app/finance/closing': page('Tổng hợp & Khóa sổ', 'Chứng từ nghiệp vụ khác, Sổ cái S03b-DN, số dư đầu kỳ, kết chuyển 911 và khóa kỳ.', { stats: 3, tabs: true }),
  '/app/finance/tax': page('Thuế & Hóa đơn ĐT', 'Đọc XML hóa đơn điện tử, bảng kê GTGT đầu vào/ra và chi phí loại trừ B4 / TNDN.', { tabs: true }),
  '/app/finance/reports': page('Báo cáo tài chính', 'Bảng cân đối phát sinh, Sổ cái, lãi/lỗ công trình và lưu chuyển dòng tiền.', { stats: 3, tabs: true }),
  '/app/finance/statutory': page('BCTC & Kê khai Thuế', 'Tờ khai 01/GTGT (TT80/TT89), 05/KK-TNCN, BCTC chuẩn TT99/2025, đối chiếu chéo & kết xuất.', { tabs: true }),
  '/app/finance/settings': page('Thiết lập kế toán', 'Thông tư 99/133, hệ thống tài khoản, khoản mục chi phí và mẫu định khoản nhanh.', { body: 'form', tabs: true }),
  '/app/documents': page('Tài liệu của tôi', 'Tài liệu và thư mục của bạn.'),
  '/app/inbox': page('Được chia sẻ', 'Tài liệu và thư mục người khác gửi cho bạn.'),
  '/app/rules': page('Văn bản ban hành', 'Quy chế, quy định, quy trình đang áp dụng.', { stats: 4, tabs: true }),
  '/app/trash': page('Thùng rác', 'Mục đã xóa sẽ tự mất sau một thời gian.'),
};
