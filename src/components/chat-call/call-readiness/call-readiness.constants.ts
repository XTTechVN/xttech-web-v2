import type { CallReadiness, CallSettingsTarget } from '@/types';

/** Cờ localStorage: đã tự xin quyền / tự mở Drawer một lần */
export const PROMPTED_KEY = 'xt-call-readiness-prompted-v2';

type ReadinessFlag = Exclude<keyof CallReadiness, 'manufacturer'>;

export interface ReadinessItem {
  key: ReadinessFlag;
  target: CallSettingsTarget;
  title: string;
  description: string;
  /** Chưa đạt thì Drawer tự mở (một lần) */
  required: boolean;
  /** Cho phép được ngay trên hộp thoại hệ thống */
  popup?: boolean;
}

export const READINESS_ITEMS: readonly ReadinessItem[] = [
  {
    key: 'notifications',
    target: 'notifications',
    popup: true,
    title: 'Thông báo của ứng dụng',
    description: 'Phải bật thì cuộc gọi đến mới hiện được khi không mở app.',
    required: true,
  },
  {
    key: 'callChannel',
    target: 'callChannel',
    title: 'Kênh thông báo "Cuộc gọi"',
    description: 'Bật kênh, cho phép âm thanh và hiện nổi trên màn hình.',
    required: true,
  },
  {
    key: 'fullScreenIntent',
    target: 'fullScreenIntent',
    title: 'Hiển thị toàn màn hình',
    description: 'Để thấy cuộc gọi đến cả khi máy đang khóa.',
    required: true,
  },
  {
    key: 'overlay',
    target: 'overlay',
    title: 'Hiển thị trên ứng dụng khác',
    description: 'Cần để hiện màn hình cuộc gọi đến khi máy không hiện thông báo. Nếu thấy danh sách ứng dụng, chọn XTTech rồi bật.',
    required: true,
  },
  {
    key: 'batteryUnrestricted',
    target: 'battery',
    popup: true,
    title: 'Không tối ưu pin',
    description: 'Tránh máy tắt ứng dụng khi chạy nền.',
    required: false,
  },
];

/** Hãng có màn "Tự khởi chạy" riêng; không đọc được trạng thái nên không đánh dấu đạt */
export const AUTO_START_BRANDS = ['xiaomi', 'redmi', 'poco', 'oppo', 'realme', 'oneplus', 'vivo', 'iqoo', 'huawei', 'honor', 'samsung'] as const;

export const XIAOMI_BRANDS = ['xiaomi', 'redmi', 'poco'] as const;

export const AUTO_START_TITLE = 'Tự khởi chạy';
export const AUTO_START_DESCRIPTION = 'Cho phép XTTech tự chạy nền. Ứng dụng không đọc được trạng thái mục này, hãy mở và kiểm tra.';
export const XIAOMI_HINT =
  'Máy Xiaomi / Redmi / Poco: vào thông tin ứng dụng XTTech, mục "Quyền khác", bật "Hiển thị cửa sổ pop-up khi chạy trong nền" và "Hiển thị trên màn hình khóa".';
