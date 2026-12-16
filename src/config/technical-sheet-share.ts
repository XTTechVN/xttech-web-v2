/** Số ngày link chia sẻ hồ sơ kỹ thuật còn hiệu lực (khớp backend). */
export const TECHNICAL_SHEET_SHARE_DAYS = 30;

/** Dịch mã lỗi backend của link chia sẻ hồ sơ kỹ thuật sang tiếng Việt. */
export const TECHNICAL_SHEET_SHARE_ERROR_MAP: Record<string, string> = {
  SHARE_LINK_NOT_FOUND: 'Liên kết không hợp lệ hoặc dự án không còn tồn tại.',
  SHARE_LINK_EXPIRED: 'Liên kết đã hết hạn. Vui lòng nhờ người gửi tạo liên kết mới.',
  SHARE_LINK_UNAVAILABLE: 'Liên kết hiện không khả dụng. Vui lòng liên hệ người gửi.',
  TOO_MANY_REQUESTS: 'Bạn thao tác quá nhanh. Vui lòng đợi ít phút rồi thử lại.',
};

export const TECHNICAL_SHEET_SHARE_ERROR_FALLBACK = 'Không thể mở hồ sơ kỹ thuật. Vui lòng thử lại.';
