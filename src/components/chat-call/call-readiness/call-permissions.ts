import { PushNotifications } from '@capacitor/push-notifications';

// Quyền xin được bằng hộp thoại hệ thống (bấm "Cho phép" ngay, không phải vào Cài đặt).

/** `true` khi đã hiện được hộp thoại; `false` khi hệ thống không hỏi nữa (đã cấp, đã từ chối hẳn, Android cũ) */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { receive } = await PushNotifications.checkPermissions();
    if (receive !== 'prompt' && receive !== 'prompt-with-rationale') return false;
    await PushNotifications.requestPermissions();
    return true;
  } catch {
    return false;
  }
}

/** Xin sẵn micro để lúc nghe máy không bị hỏi; đã cấp thì không hiện gì */
export async function requestMicrophonePermission(): Promise<void> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch {
    // Từ chối hoặc máy đang bận hỏi quyền khác: sẽ hỏi lại khi nghe / gọi
  }
}
