export const APP_VERSION = '1.0.0';
export const APP_NAME = 'XTTech';

/**
 * Backend API Base URL
 * Ưu tiên đọc từ biến môi trường NEXT_PUBLIC_API_URL trong .env / .env.local
 */
export const BASE_API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://api.xttech.vn'
    : 'https://dev-xt-api-v2.up.railway.app');

export const BASE_WS_URL = BASE_API_URL.replace(/^http/, 'ws');

/**
 * MinIO Public Media Storage URL
 * Ưu tiên đọc từ NEXT_PUBLIC_MINIO_URL trong .env / .env.local
 */
export const BASE_MINIO_URL =
  process.env.NEXT_PUBLIC_MINIO_URL || 'https://minio-production-2298.up.railway.app';

/**
 * URL video giới thiệu công ty trên trang /introduce (lưu trên MinIO thay vì commit vào Git)
 * Có thể ghi đè qua biến môi trường NEXT_PUBLIC_INTRO_VIDEO_URL
 */
export const INTRO_VIDEO_URL ='https://minio-production-2298.up.railway.app/xttech-prod/Untitled_Scene_11-20_05_14_42_20261120121859.mp4'
/**
 * Website Canonical Domain (bắt buộc URL hợp lệ có protocol để phục vụ metadataBase)
 * Ưu tiên đọc từ NEXT_PUBLIC_SITE_URL trong .env / .env.local
 */
export const BASE_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://xttech.vn' : 'http://localhost:3000')
).replace(/\/+$/, '');

/**
 * Meta (Facebook) Pixel ID
 * Chỉ kích hoạt khi được cấu hình rõ ràng trong biến môi trường NEXT_PUBLIC_FB_PIXEL_ID
 * Tránh hardcode ID tracking để không làm nhiễm bẩn dữ liệu quảng cáo môi trường Dev/Test
 */
export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_ID || '';

/** Nhóm Zalo hỗ trợ kỹ thuật, mở từ chân sidebar */
export const ZALO_SUPPORT_URL = 'https://zalo.me/g/erv3bny3uug6i1qgbqez';

/**
 * Tải tệp lên thẳng MinIO (link ký tạm) thay vì qua API. MẶC ĐỊNH TẮT;
 * chỉ bật (NEXT_PUBLIC_DIRECT_UPLOAD=true) sau khi MinIO đã cấu hình CORS và expose header ETag.
 */
export const DIRECT_UPLOAD_ENABLED = process.env.NEXT_PUBLIC_DIRECT_UPLOAD === 'true';
