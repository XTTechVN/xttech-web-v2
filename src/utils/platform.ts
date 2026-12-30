import { Capacitor } from '@capacitor/core';

/** App iOS native (App Store cấm mời mua ngoài app). Android và web không tính. */
export const isIosApp = (): boolean => Capacitor.getPlatform() === 'ios';
