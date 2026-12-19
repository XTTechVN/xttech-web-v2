/** Chế độ tải lên trực tiếp do máy chủ cấp khi mở phiên */
export const UPLOAD_MODE = {
  post: 'post',
  multipart: 'multipart',
} as const;

export type UploadMode = (typeof UPLOAD_MODE)[keyof typeof UPLOAD_MODE];

/** Số phần tải song song tối đa cho một tệp */
export const UPLOAD_MAX_PARALLEL_PARTS = 4;

/** Độ trễ (ms) giữa các lần thử lại từng phần của hàng đợi multipart tự viết khi lỗi mạng tạm thời */
export const UPLOAD_RETRY_DELAYS_MS = [0, 1000, 3000];
