import { Capacitor } from '@capacitor/core';
import { useAuthStore } from '@/stores';
import { NativeTracking } from './useLocationTracker';

/** Đăng xuất: dừng định vị nền (app điện thoại) rồi xóa phiên */
export async function signOutApp() {
  if (Capacitor.isNativePlatform()) {
    await NativeTracking.stopTracking().catch(() => undefined);
  }
  await useAuthStore.getState().signout();
}
