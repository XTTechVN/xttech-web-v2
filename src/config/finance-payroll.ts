import type { PayrollGroup } from '@/types';

export const PAYROLL_GROUP_MAP: Record<PayrollGroup, string> = {
  direct: 'Trực tiếp sản xuất',
  workshop: 'Quản lý phân xưởng',
  selling: 'Bán hàng',
  admin: 'Quản lý doanh nghiệp',
};

/** Đợt trả lương trong tháng, máy chủ nhận 1 đến 9 */
export const PAYROLL_RUN_OPTIONS = Array.from({ length: 9 }, (_, i) => ({ value: String(i + 1), label: `Đợt ${i + 1}` }));

/** Câu dự phòng khi máy chủ không gửi kèm câu */
export const PAYROLL_ISSUE_MAP: Record<string, string> = {
  GROUP_INVALID: 'Nhóm chi phí không đúng. Chọn theo danh sách trong tệp mẫu.',
  AMOUNT_INVALID: 'Số tiền không đọc được hoặc bị âm.',
  PROJECT_REQUIRED: 'Nhân công trực tiếp phải có mã công trình.',
  PROJECT_NOT_ALLOWED: 'Chi phí phân xưởng không ghi mã công trình; hệ thống phân bổ sau.',
  PROJECT_NOT_FOUND: 'Không có công trình theo mã đã nhập.',
  DEPARTMENT_NOT_FOUND: 'Không có bộ phận theo tên đã nhập.',
  DEDUCTION_EXCEEDS_GROSS: 'Phần trừ lớn hơn tổng thu nhập.',
  NET_MISMATCH: 'Cột Thực lĩnh khác Tổng thu nhập trừ các khoản trừ.',
  PIT_ENTRIES_REQUIRED: 'Nhớ nhập bảng khấu trừ thuế TNCN, nếu không bước đối chiếu RC-06 sẽ lệch.',
  ADVANCE_AGGREGATED:
    'Khoản trừ tạm ứng ghi gộp, không trừ vào số dư tạm ứng của từng người. Nếu theo dõi theo người, để trống cột này và lập phiếu riêng.',
};
