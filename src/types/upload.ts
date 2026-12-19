import type { UploadMode } from '@/config/upload';

/** Thông tin POST policy do máy chủ cấp (mode `post`) */
export interface DirectUploadPost {
  url: string;
  fields: Record<string, string>;
}

/** Phiên tải lên trực tiếp do máy chủ mở (kết quả bước init) */
export interface DirectUploadSession {
  uploadId: string;
  mode: UploadMode;
  post: DirectUploadPost | null;
  partSize: number | null;
  partCount: number | null;
  expiresAt: string;
}

export interface UploadPartUrl {
  partNumber: number;
  url: string;
}

export interface UploadPartUrls {
  parts: UploadPartUrl[];
  expiresAt: string;
}

/** Phần đã tải xong (gửi lại ở bước complete của mode `multipart`) */
export interface UploadedPart {
  partNumber: number;
  etag: string;
}

/** Body bước init của tệp đính kèm chat */
export interface ChatAttachmentUploadInit {
  fileName: string;
  size: number;
  contentType: string | null;
}
