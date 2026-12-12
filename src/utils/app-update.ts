import { Capacitor, registerPlugin } from '@capacitor/core';
import { APP_VERSION } from '@/config';

// Plugin Android tự viết `AppUpdate` (cập nhật APK trong app); chỉ đăng ký ở đây.
interface AppUpdateNativePlugin {
  getAppVersion(): Promise<{ versionCode: number; versionName: string }>;
  canInstall(): Promise<{ canInstall: boolean }>;
  openInstallPermissionSettings(): Promise<{ success: boolean }>;
  downloadAndInstall(options: { url: string }): Promise<{ success: boolean; needPermission?: boolean; installedTriggered?: boolean }>;
  installDownloadedApk(): Promise<{ success: boolean }>;
  addListener(eventName: 'downloadProgress', listenerFunc: (data: { percent: number; loaded: number; total: number }) => void): Promise<{ remove: () => void }>;
  addListener(eventName: 'downloadError', listenerFunc: (data: { message: string }) => void): Promise<{ remove: () => void }>;
}

export const AppUpdate = registerPlugin<AppUpdateNativePlugin>('AppUpdate');

/** Giới hạn độ dài `appVersion` khi đăng ký thiết bị nhận thông báo đẩy */
const MAX_APP_VERSION_LENGTH = 40;

/** Phiên bản gửi lên máy chủ: Android là `{versionName}+{versionCode}` của APK đang cài; nơi khác hoặc lỗi là `APP_VERSION` */
export async function getDeviceAppVersion(): Promise<string> {
  if (Capacitor.getPlatform() !== 'android') return APP_VERSION;
  try {
    const { versionName, versionCode } = await AppUpdate.getAppVersion();
    return `${versionName}+${versionCode}`.slice(0, MAX_APP_VERSION_LENGTH);
  } catch {
    return APP_VERSION;
  }
}
