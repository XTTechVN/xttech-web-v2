// Câu chữ của lớp phủ chào mừng gói dùng thử
export const TRIAL_WELCOME_TEXT = {
  ariaLabel: 'Chúc mừng bạn nhận gói dùng thử',
  eyebrow: 'Chúc mừng!',
  titleLead: (trialDays: number) => `Bạn nhận được ${trialDays} ngày`,
  titleTrial: 'dùng thử',
  titlePlan: (planName: string) => `gói ${planName}`,
  expiresLabel: 'Dùng thử đến hết ngày',
  workspace: 'Giao diện làm việc của bạn',
  activated: (planName: string) => `Đã kích hoạt gói ${planName}`,
  giftLabel: 'Quà tặng kèm theo',
  giftValue: 'Gói đào tạo trị giá 5.000.000đ',
  giftNote: 'Liên hệ đội hỗ trợ để đặt lịch đào tạo cho doanh nghiệp của bạn',
  support: 'Tham gia cộng đồng hỗ trợ',
  start: 'Bắt đầu sử dụng',
  swipe: 'Trượt lên để bắt đầu',
  close: 'Đóng thông báo',
} as const;

// Đặc quyền theo hạn mức gói Pt trong bảng giá (plan_limits); chỉ hiện khi gói dùng thử là Pt
export const TRIAL_WELCOME_PERKS = {
  planPrefix: 'Pt',
  items: [
    'Không giới hạn công trình, khách hàng, công việc',
    'Không giới hạn nhân sự, chấm công, kế toán',
    'Lưu trữ tới 1.000 GB',
    'Chat, bản đồ, tin tức không giới hạn',
  ],
} as const;
