// Luồng màn hình: chạy trái sang phải, `via` là nút bấm ở màn trước. Gõ sai id thì TypeScript báo lỗi.
import type { ScreenId } from '../_components/screens';

/** `set`: các màn đứng cạnh nhau, không có mũi tên (trạng thái). */
export type Flow = { feature: string; title: string; set?: boolean; steps: { id: ScreenId; via?: string }[] };

export const FLOWS: Flow[] = [
  { feature: 'Tổng quan', title: 'Từ tổng quan tới doanh nghiệp cần xử lý', steps: [{ id: 'tong-quan' }, { id: 'dn-danh-sach', via: 'Menu “Doanh nghiệp”' }, { id: 'dn-tong-quan', via: 'Chọn một doanh nghiệp' }] },
  { feature: 'Tổng quan', title: 'Trạng thái', set: true, steps: [{ id: 'tong-quan-can-chu-y' }, { id: 'tong-quan-tai' }, { id: 'tong-quan-loi' }] },
  { feature: 'Doanh nghiệp', title: 'Xem người dùng của một doanh nghiệp', steps: [{ id: 'dn-danh-sach' }, { id: 'dn-tong-quan', via: 'Chọn một doanh nghiệp' }, { id: 'dn-nguoi-dung', via: 'Tab “Người dùng”' }, { id: 'dn-nguoi-dung-chi-tiet', via: 'Chọn một người' }] },
  { feature: 'Doanh nghiệp', title: 'Vai trò và nhật ký', steps: [{ id: 'dn-tong-quan' }, { id: 'dn-vai-tro', via: 'Tab “Vai trò”' }, { id: 'dn-vai-tro-chi-tiet', via: 'Chọn một vai trò' }, { id: 'dn-nhat-ky', via: 'Tab “Nhật ký”' }] },
  { feature: 'Doanh nghiệp', title: 'Đổi gói', steps: [{ id: 'dn-tong-quan' }, { id: 'dn-cau-hinh', via: 'Tab “Cấu hình”' }, { id: 'dn-doi-goi', via: 'Bấm “Đổi gói”' }, { id: 'dn-doi-goi-tra-phi', via: 'Chọn gói trả phí' }] },
  { feature: 'Doanh nghiệp', title: 'Chọn nhóm chức năng cho Trợ lý AI', steps: [{ id: 'dn-cau-hinh' }, { id: 'dn-nhom-ai', via: 'Bấm “Chỉnh”' }] },
  { feature: 'Doanh nghiệp', title: 'Xóa doanh nghiệp', steps: [{ id: 'dn-cau-hinh' }, { id: 'dn-xoa', via: 'Bấm “Xóa doanh nghiệp”' }, { id: 'dn-danh-sach', via: 'Gõ tên, “Xóa vĩnh viễn”' }] },
  { feature: 'Doanh nghiệp', title: 'Trường hợp khác', set: true, steps: [{ id: 'dn-trong' }, { id: 'dn-nen-tang' }] },
  { feature: 'Người dùng', title: 'Tìm một người trên toàn nền tảng', steps: [{ id: 'nd-danh-sach' }, { id: 'nd-chi-tiet', via: 'Chọn một người' }, { id: 'dn-tong-quan', via: 'Bấm tên doanh nghiệp' }] },
  { feature: 'Người dùng', title: 'Trạng thái', set: true, steps: [{ id: 'nd-khong-thay' }] },
  { feature: 'Gói dịch vụ', title: 'Xem và sửa gói', steps: [{ id: 'goi-combo' }, { id: 'goi-xem', via: 'Chọn một gói' }, { id: 'goi-sua', via: 'Bấm bút chì' }] },
  { feature: 'Gói dịch vụ', title: 'Cài dùng thử', steps: [{ id: 'goi-combo' }, { id: 'goi-dung-thu', via: 'Bấm “Cấu hình dùng thử”' }] },
  { feature: 'Gói dịch vụ', title: 'Các tab', steps: [{ id: 'goi-combo' }, { id: 'goi-mua-le', via: 'Tab “Mua lẻ”' }, { id: 'goi-mua-them', via: 'Tab “Mua thêm”' }, { id: 'goi-bang-gia', via: 'Tab “Bảng giá”' }] },
  { feature: 'Danh mục quyền', title: 'Xem quyền', steps: [{ id: 'quyen' }, { id: 'quyen-mo', via: 'Bấm một phân hệ' }] },
  { feature: 'Phiên bản ứng dụng', title: 'Phát hành', steps: [{ id: 'pb-trong' }, { id: 'pb-phat-hanh', via: 'Bấm “Phát hành bản mới”' }] },
  { feature: 'Phiên bản ứng dụng', title: 'Xem và lọc', steps: [{ id: 'pb-danh-sach' }, { id: 'pb-chi-tiet', via: 'Chọn một bản' }, { id: 'pb-loc', via: 'Đóng, bấm “Lọc”' }] },
  { feature: 'Tin tức', title: 'Viết bài', steps: [{ id: 'tin-trong' }, { id: 'tin-viet', via: 'Bấm “Viết bài mới”' }] },
  { feature: 'Tin tức', title: 'Xem, sửa', steps: [{ id: 'tin-danh-sach' }, { id: 'tin-xem', via: 'Chọn một bài' }, { id: 'tin-sua', via: 'Bấm “Sửa”' }] },
  { feature: 'Tin tức', title: 'Lọc và xóa', steps: [{ id: 'tin-danh-sach' }, { id: 'tin-loc', via: 'Bấm “Lọc”' }, { id: 'tin-xem', via: 'Đóng, chọn một bài' }, { id: 'tin-xoa', via: 'Bấm “Xóa”' }] },
];
