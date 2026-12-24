// Tên ngắn của phân hệ gói dịch vụ, dùng cho bảng và khối gọn; khoá lạ thì dùng tên đầy đủ từ API
export const MODULE_SHORT_NAMES: Record<string, string> = {
  hr: 'Nhân sự',
  project: 'Dự án',
  task: 'Công việc',
  customer: 'Khách hàng',
  doc: 'Tài liệu',
  attendance: 'Chấm công',
  map: 'Bản đồ',
  news: 'Tin tức',
  chat: 'Nhắn tin',
  accounting: 'Kế toán',
  quotation_save: 'Lần lưu báo giá',
};

export const moduleShortName = (key: string, fallback = key) => MODULE_SHORT_NAMES[key] ?? fallback;
