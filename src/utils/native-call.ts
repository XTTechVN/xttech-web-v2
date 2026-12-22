import { Capacitor, registerPlugin } from '@capacitor/core';
import type {
  AudioOutputDevice,
  CallReadiness,
  CallSettingsTarget,
  NativeCallAction,
  NativeCallListenerHandle,
  NativeCallLogEntry,
  NativeCallPlugin,
} from '@/types';

// Plugin tự viết: Android (thông báo/màn hình cuộc gọi đến) và iOS (CallKit + PushKit). Web không có: mọi hàm là no-op an toàn.
// Không hàm nào ném lỗi: APK/IPA cũ thiếu hàm thì trả giá trị mặc định.
const plugin = registerPlugin<NativeCallPlugin>('NativeCall');

const NO_ACTION: NativeCallAction = { action: 'none' };
/** iOS: chờ CallKit báo đã nhận cuộc gọi (VoIP push thường tới trước WebSocket, đôi khi sau vài giây) */
const OWNS_RINGING_WAIT_MS = 3000;

const isAndroid = (): boolean => Capacitor.getPlatform() === 'android';
const isIos = (): boolean => Capacitor.getPlatform() === 'ios';
const isSupported = (): boolean => isAndroid() || isIos();

const removeHandle = (handle: NativeCallListenerHandle | null) => {
  if (!handle) return;
  try {
    void Promise.resolve(handle.remove()).catch(() => undefined);
  } catch {
    // Plugin đã gỡ: bỏ qua
  }
};

export const NativeCall = {
  /** App Android hoặc iOS (có plugin cuộc gọi native) */
  isSupported,
  isAndroid,
  isIos,

  /** Hành động đang chờ từ thông báo native / CallKit (native trả rồi xóa). Plugin thiếu hoặc lỗi: coi như không có */
  async getPendingAction(): Promise<NativeCallAction> {
    if (!isSupported()) return NO_ACTION;
    try {
      return await plugin.getPendingAction();
    } catch {
      return NO_ACTION;
    }
  },

  /** Đặt địa chỉ API cho native (lưu lại để Từ chối / hỏi trạng thái dùng khi app tắt); không bao giờ ném lỗi */
  async configure(apiBaseUrl: string): Promise<void> {
    if (!isSupported()) return;
    try {
      await plugin.configure({ apiBaseUrl });
    } catch {
      // Bản app cũ chưa có configure hoặc địa chỉ bị từ chối: bỏ qua
    }
  },

  /** Tắt thông báo và chuông native của cuộc gọi (iOS: kết thúc CallKit, không gửi từ chối); không bao giờ ném lỗi */
  async cancelCall(callId: string): Promise<void> {
    if (!isSupported()) return;
    try {
      await plugin.cancelCall({ callId });
    } catch {
      // Plugin thiếu hoặc thông báo đã tắt: bỏ qua
    }
  },

  /**
   * iOS: CallKit đang reo cuộc gọi này thì JS không reo và không `cancelCall` (một chuông duy nhất).
   * Chưa thấy thì chờ sự kiện `callReported` tối đa 3 giây. Android / web / lỗi: `false` (JS tự reo như cũ).
   */
  async ownsRinging(callId: string): Promise<boolean> {
    if (!isIos()) return false;
    let handle: NativeCallListenerHandle | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      let markReported: () => void = () => undefined;
      const reported = new Promise<boolean>((resolve) => {
        markReported = () => resolve(true);
        timer = setTimeout(() => resolve(false), OWNS_RINGING_WAIT_MS);
      });
      // Nghe trước rồi mới hỏi: không lỡ sự kiện tới giữa hai bước
      handle = await plugin.addListener('callReported', (event) => {
        if (event.callId === callId) markReported();
      });
      if ((await plugin.hasCall({ callId })).value) return true;
      return await reported;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
      removeHandle(handle);
    }
  },

  /** Đổ chuông + rung native. `false` khi không làm được (không phải Android, APK cũ chưa có hàm, lỗi) để nơi gọi tự phát chuông web */
  async startRinging(): Promise<boolean> {
    if (!isAndroid()) return false;
    try {
      await plugin.startRinging();
      return true;
    } catch {
      return false;
    }
  },

  /** Dừng chuông + rung native; không bao giờ ném lỗi */
  async stopRinging(): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.stopRinging();
    } catch {
      // APK cũ chưa có hàm: không có gì để dừng
    }
  },

  /** Giữ micro suốt cuộc gọi khi tắt màn hình / ra app khác (Android: dịch vụ nền, iOS: AVAudioSession). Bản app cũ chưa có hàm hoặc lỗi: bỏ qua, cuộc gọi vẫn chạy như cũ */
  async startCallService(): Promise<void> {
    if (!isSupported()) return;
    try {
      await plugin.startCallService();
    } catch {
      // APK cũ: không có dịch vụ nền
    }
  },

  /** Tắt phần giữ micro; không bao giờ ném lỗi */
  async stopCallService(): Promise<void> {
    if (!isSupported()) return;
    try {
      await plugin.stopCallService();
    } catch {
      // APK cũ hoặc dịch vụ đã tắt: bỏ qua
    }
  },

  /** Chuyển tiếng cuộc gọi sang loa ngoài (true) hoặc loa trong / tai nghe (false). `false` khi không làm được (web, app cũ chưa có hàm, lỗi) */
  async setSpeaker(enabled: boolean): Promise<boolean> {
    if (!isSupported()) return false;
    try {
      return (await plugin.setSpeaker({ enabled })).applied;
    } catch {
      return false;
    }
  },

  /** Danh sách thiết bị phát tiếng cuộc gọi; mảng rỗng khi không phải app native hoặc app cũ chưa có hàm (giao diện quay về nút loa ngoài/trong) */
  async getAudioOutputs(): Promise<AudioOutputDevice[]> {
    if (!isSupported()) return [];
    try {
      return (await plugin.getAudioOutputs()).outputs;
    } catch {
      return [];
    }
  },

  /** Chuyển tiếng cuộc gọi sang thiết bị `id`; `false` khi không chuyển được */
  async setAudioOutput(id: string): Promise<boolean> {
    if (!isSupported()) return false;
    try {
      return (await plugin.setAudioOutput({ id })).applied;
    } catch {
      return false;
    }
  },

  /** Android 12+: xin quyền Bluetooth để liệt kê tai nghe; `true` khi đã có quyền hoặc không cần quyền */
  async requestBluetoothAccess(): Promise<boolean> {
    if (!isAndroid()) return true;
    try {
      return (await plugin.requestBluetoothAccess()).granted;
    } catch {
      return false;
    }
  },

  /** Nghe danh sách thiết bị phát đổi (cắm / rút tai nghe, Bluetooth); trả hàm gỡ */
  async onAudioOutputsChanged(listener: (outputs: AudioOutputDevice[]) => void): Promise<() => void> {
    if (!isSupported()) return () => undefined;
    try {
      const handle = await plugin.addListener('audioOutputsChanged', ({ outputs }) => listener(outputs));
      return () => removeHandle(handle);
    } catch {
      return () => undefined;
    }
  },

  /** Android: trạng thái quyền nhận cuộc gọi; `null` khi không phải Android, APK cũ chưa có hàm hoặc lỗi */
  async getCallReadiness(): Promise<CallReadiness | null> {
    if (!isAndroid()) return null;
    try {
      return await plugin.getCallReadiness();
    } catch {
      return null;
    }
  },

  /** Android: nghe lúc app trở lại phía trước; trả hàm gỡ (no-op nếu không có plugin) */
  async onAppResume(listener: () => void): Promise<() => void> {
    if (!isAndroid()) return () => undefined;
    try {
      const handle = await plugin.addListener('appResume', listener);
      return () => removeHandle(handle);
    } catch {
      return () => undefined;
    }
  },

  /** Android: mở màn cài đặt của một mục; không bao giờ ném lỗi */
  async openCallSettings(target: CallSettingsTarget): Promise<void> {
    if (!isAndroid()) return;
    try {
      await plugin.openCallSettings({ target });
    } catch {
      // APK cũ chưa có hàm hoặc máy không mở được màn cài đặt: bỏ qua
    }
  },

  /** Nghe hành động trên thông báo / CallKit khi app đang chạy; trả hàm gỡ (no-op nếu không có plugin) */
  async onCallAction(listener: (action: NativeCallAction) => void): Promise<() => void> {
    if (!isSupported()) return () => undefined;
    try {
      const handle = await plugin.addListener('callAction', (action) => {
        if (action.action !== 'none') listener(action);
      });
      return () => removeHandle(handle);
    } catch {
      return () => undefined;
    }
  },

  /** iOS: token PushKit VoIP hiện tại; `null` khi chưa có / không phải iOS / IPA cũ */
  async getVoipToken(): Promise<string | null> {
    if (!isIos()) return null;
    try {
      return (await plugin.getVoipToken()).token || null;
    } catch {
      return null;
    }
  },

  /** iOS: nghe token VoIP (PushKit có thể cấp sau khi app đã chạy); trả hàm gỡ */
  async onVoipToken(listener: (token: string) => void): Promise<() => void> {
    if (!isIos()) return () => undefined;
    try {
      const handle = await plugin.addListener('voipToken', ({ token }) => {
        if (token) listener(token);
      });
      return () => removeHandle(handle);
    } catch {
      return () => undefined;
    }
  },

  /** iOS: bật/tắt nhận cuộc gọi qua VoIP push; không bao giờ ném lỗi */
  async setVoipEnabled(enabled: boolean): Promise<void> {
    if (!isIos()) return;
    try {
      await plugin.setVoipEnabled({ enabled });
    } catch {
      // IPA cũ chưa có CallKit: không có gì để bật/tắt
    }
  },

  /** iOS: nhật ký chẩn đoán cuộc gọi native (50 sự kiện gần nhất); nơi khác hoặc lỗi: mảng rỗng */
  async getCallLog(): Promise<NativeCallLogEntry[]> {
    if (!isIos()) return [];
    try {
      return (await plugin.getCallLog()).entries;
    } catch {
      return [];
    }
  },
};
