import { BASE_MINIO_URL } from '@/config';

/** URL có thuộc kho tệp công khai (MinIO) không; chỉ những URL này mới được tải mà không gửi token */
export function isPublicFileUrl(url: string): boolean {
  if (!url) return false;
  try {
    return new URL(url).origin === new URL(BASE_MINIO_URL).origin;
  } catch {
    return false;
  }
}

/**
 * Tải tệp công khai (MinIO) bằng fetch thuần: KHÔNG gửi Authorization/cookie,
 * tránh preflight CORS thừa và không rò token sang miền lưu trữ.
 */
export async function fetchPublicFile(url: string, as?: 'arrayBuffer', init?: RequestInit): Promise<ArrayBuffer>;
export async function fetchPublicFile(url: string, as: 'blob', init?: RequestInit): Promise<Blob>;
export async function fetchPublicFile(
  url: string,
  as: 'arrayBuffer' | 'blob' = 'arrayBuffer',
  init?: RequestInit,
): Promise<ArrayBuffer | Blob> {
  const res = await fetch(url, { ...init, credentials: 'omit' });
  if (!res.ok) throw new Error(`Lỗi nạp tệp: ${res.status} ${res.statusText}`);
  return as === 'blob' ? res.blob() : res.arrayBuffer();
}
