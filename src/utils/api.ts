import axios from 'axios';
import { useAuthStore } from '@/stores';
import { BASE_API_URL } from '@/config';
import { wipeChatKeys } from '@/stores/useChatKeysStore';
import { clearPushRegistration } from '@/utils/push-notifications';
import { compressFormDataImages } from '@/utils/image-compress';

const api = axios.create({
  baseURL: BASE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Thêm request interceptor để đính kèm access token mới nhất vào header của mỗi request
api.interceptors.request.use(
  (config) => {
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    // Nếu body là FormData, xóa Content-Type mặc định ('application/json')
    // để trình duyệt tự động gắn 'multipart/form-data; boundary=...' chuẩn xác
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else {
        delete config.headers['Content-Type'];
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Nén ảnh ở máy trước khi tải lên (chỉ lưu bản nén). Bỏ qua: trợ lý AI (cần ảnh bản vẽ nét), thư viện tài liệu (giữ tệp gốc),
// ảnh hồ sơ doanh nghiệp (BE chỉ nhận png/jpg) và ảnh xem trước vị trí cửa (BE ép PNG, ảnh CAD dựng sẵn).
const SKIP_IMAGE_COMPRESS =
  /\/api\/v1\/(assistant|documents?|organization\/profile)(\/|$|\?)|\/positions\/[^/]+\/preview-image/;
api.interceptors.request.use(async (config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData && !SKIP_IMAGE_COMPRESS.test(config.url ?? '')) {
    config.data = await compressFormDataImages(config.data);
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((item) => {
    if (error) {
      item.reject(error);
    } else if (token) {
      item.resolve(token);
    }
  });
  failedQueue = [];
};

const clearSessionAndRedirect = () => {
  void wipeChatKeys();
  // Phiên đã hết hạn nên không gọi được máy chủ: chỉ dọn token phía máy
  void clearPushRegistration(false);
  useAuthStore.setState({
    isAuthenticated: false,
    accessToken: '',
    refreshToken: '',
    user: null,
  });
  if (typeof document !== 'undefined') {
    document.cookie = 'xt-auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
  }
  if (typeof window !== 'undefined' && !window.location.pathname.includes('/signin')) {
    window.location.replace('/signin');
  }
};

// Tự động refresh access token khi expired với cơ chế Queue & Mutex Lock
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) {
      return Promise.reject(error);
    }

    // Bỏ qua các API auth cơ bản để tránh lặp vô tận
    const requestUrl = originalRequest.url || '';
    if (
      requestUrl.includes('/auth/signin') ||
      requestUrl.includes('/auth/signup') ||
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/logout')
    ) {
      return Promise.reject(error);
    }

    const statusCode = error.response?.status ?? error.status;

    // Tài khoản bị bắt đổi mật khẩu: đưa tới trang đổi mật khẩu thay vì để các trang báo lỗi
    if (statusCode === 403 && error.response?.data?.details?.code === 'MUST_CHANGE_PASSWORD') {
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/change-password')) {
        window.location.replace('/app/change-password');
      }
      return Promise.reject(error);
    }

    // Chỉ can thiệp khi gặp mã 401 và request chưa từng retry
    if (statusCode !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Nếu đang có tiến trình refresh chạy trước, đưa request này vào hàng đợi
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newAccessToken) => {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        })
        .catch((queueError) => Promise.reject(queueError));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = useAuthStore.getState().refreshToken;
      if (!refreshToken) {
        throw new Error('Không có refresh token');
      }

      const response = await axios.post(`${BASE_API_URL}/api/v1/auth/refresh`, {
        refreshToken,
      });

      // Backend trả về camelCase chuẩn theo quy chuẩn dự án (Rule 13)
      const newAccessToken: string | undefined = response.data?.accessToken;
      const newRefreshToken: string | undefined = response.data?.refreshToken;
      if (!newAccessToken) {
        throw new Error('API refresh không trả về access token mới');
      }

      useAuthStore.getState().setTokens(newAccessToken, newRefreshToken);

      // Giải phóng hàng đợi cho tất cả các request đang chờ
      processQueue(null, newAccessToken);

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      // Refresh thất bại -> reject toàn bộ hàng đợi và đăng xuất
      processQueue(refreshError, null);
      clearSessionAndRedirect();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default api;
