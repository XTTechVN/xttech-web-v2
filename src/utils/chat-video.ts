import { POSTER_MAX_CHARS, POSTER_PREFIX } from '@/utils/chat-file';

const POSTER_WIDTH = 144;
const TIMEOUT_MS = 5000;

/**
 * Đọc thời lượng và chụp một khung hình làm ảnh bìa ở máy người gửi (video chưa lên máy chủ).
 * Trình duyệt không đọc được định dạng này hoặc quá thời gian thì trả {} và video vẫn gửi bình thường.
 */
export async function videoMeta(file: File): Promise<{ duration?: number; poster?: string; width?: number; height?: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    return await new Promise((resolve) => {
      const timer = window.setTimeout(() => resolve({}), TIMEOUT_MS);
      const done = (value: { duration?: number; poster?: string; width?: number; height?: number }) => {
        window.clearTimeout(timer);
        resolve(value);
      };
      video.onerror = () => done({});
      video.onloadedmetadata = () => {
        // Khung hình thứ ~1 giây (hoặc đầu video nếu ngắn) thường đẹp hơn khung đen đầu tiên
        video.currentTime = Math.min(1, (video.duration || 0) / 10);
      };
      video.onseeked = () => {
        const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : undefined;
        const size = video.videoWidth && video.videoHeight ? { width: video.videoWidth, height: video.videoHeight } : {};
        try {
          const ratio = video.videoHeight && video.videoWidth ? video.videoHeight / video.videoWidth : 9 / 16;
          const canvas = document.createElement('canvas');
          canvas.width = POSTER_WIDTH;
          canvas.height = Math.max(1, Math.round(POSTER_WIDTH * ratio));
          canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
          const poster = canvas.toDataURL('image/jpeg', 0.5);
          done({ duration, ...size, ...(poster.startsWith(POSTER_PREFIX) && poster.length <= POSTER_MAX_CHARS ? { poster } : {}) });
        } catch {
          done({ duration, ...size });
        }
      };
      video.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
  }
}
