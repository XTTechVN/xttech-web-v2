/** Hành động người dùng chọn trên thông báo/màn hình cuộc gọi đến native (Android) hoặc CallKit (iOS), plugin `NativeCall` */
export type NativeCallActionName = 'answer' | 'decline' | 'open' | 'none';

export interface NativeCallAction {
  action: NativeCallActionName;
  callId?: string;
  conversationId?: number;
  video?: boolean;
  fromName?: string;
}

/** Một dòng nhật ký chẩn đoán cuộc gọi của native iOS (không chứa token) */
export interface NativeCallLogEntry {
  /** ms epoch */
  at: number;
  event: string;
  /** 8 ký tự đầu của callId */
  callId?: string;
  /** Mã HTTP / mã lỗi / lý do */
  detail?: string;
  /** Số lần lặp liên tiếp đã gộp */
  count?: number;
}

/** Loại thiết bị phát tiếng cuộc gọi: loa ngoài, loa trong (ốp tai), tai nghe Bluetooth, tai nghe có dây (cả USB), khác (xe, AirPlay…) */
export type AudioOutputKind = 'speaker' | 'earpiece' | 'bluetooth' | 'wired' | 'other';

/** Một thiết bị phát tiếng cuộc gọi do hệ thống liệt kê (Android: AudioManager; iPhone: WebKit, không qua plugin) */
export interface AudioOutputDevice {
  /** Mã do native cấp, chỉ dùng để truyền lại cho `setAudioOutput` */
  id: string;
  kind: AudioOutputKind;
  /** Tên thiết bị (tai nghe Bluetooth có tên riêng); loa ngoài / loa trong để nhãn cho JS */
  name: string;
  selected: boolean;
}

export interface NativeCallListenerHandle {
  remove: () => Promise<void> | void;
}

export interface CallReadiness {
  notifications: boolean;
  /** Kênh "Cuộc gọi" tồn tại và còn mức ưu tiên cao */
  callChannel: boolean;
  fullScreenIntent: boolean;
  batteryUnrestricted: boolean;
  /** "Hiển thị trên ứng dụng khác"; APK cũ không trả */
  overlay?: boolean;
  manufacturer: string;
}

export type CallSettingsTarget = 'notifications' | 'callChannel' | 'fullScreenIntent' | 'overlay' | 'battery' | 'autoStart';

export interface NativeCallPlugin {
  /** Native trả hành động đang chờ rồi xóa; quá 60 giây thì coi như không có */
  getPendingAction(): Promise<NativeCallAction>;
  /** Cho native biết địa chỉ API (không gồm /api/v1) để nút Từ chối báo được cho người gọi khi app tắt */
  configure(options: { apiBaseUrl: string }): Promise<void>;
  /** Tắt thông báo và chuông native của cuộc gọi (iOS: kết thúc CallKit, không gửi từ chối) */
  cancelCall(options: { callId: string }): Promise<void>;
  /** Android: app đang mở có cuộc gọi đến, chuông hệ thống + rung theo chế độ Chuông / Rung / Im lặng của máy */
  startRinging(): Promise<void>;
  stopRinging(): Promise<void>;
  /** Android: dịch vụ nền giữ micro; iOS: giữ AVAudioSession cuộc gọi. Suốt cuộc gọi, để tắt màn hình vẫn nói được */
  startCallService(): Promise<{ started: boolean }>;
  stopCallService(): Promise<void>;
  /** Android (ba hàm chọn loa dưới đây; iOS không làm gì, JS chọn qua WebKit): loa ngoài (true) hoặc loa trong / tai nghe (false) cho tiếng cuộc gọi; `applied` false khi máy không đổi được */
  setSpeaker(options: { enabled: boolean }): Promise<{ applied: boolean }>;
  /** Danh sách thiết bị phát hiện có (loa ngoài, loa trong, tai nghe…) và thiết bị đang dùng */
  getAudioOutputs(): Promise<{ outputs: AudioOutputDevice[] }>;
  /** Chuyển tiếng cuộc gọi sang thiết bị có mã `id` (lấy từ `getAudioOutputs`); `applied` false khi không chuyển được */
  setAudioOutput(options: { id: string }): Promise<{ applied: boolean }>;
  /** Android 12+: xin quyền BLUETOOTH_CONNECT để thấy và chọn tai nghe Bluetooth; nơi khác luôn `granted` */
  requestBluetoothAccess(): Promise<{ granted: boolean }>;
  /** Cắm / rút tai nghe, kết nối Bluetooth: danh sách thiết bị phát đổi */
  addListener(eventName: 'audioOutputsChanged', listener: (event: { outputs: AudioOutputDevice[] }) => void): Promise<NativeCallListenerHandle>;
  /** Android: trạng thái các quyền quyết định cuộc gọi đến có hiện được hay không */
  getCallReadiness(): Promise<CallReadiness>;
  /** Android: mở màn cài đặt của một mục; không có màn riêng thì mở thông tin ứng dụng */
  openCallSettings(options: { target: CallSettingsTarget }): Promise<void>;
  /** Android: Activity trở lại phía trước (kể cả sau hộp thoại hệ thống) */
  addListener(eventName: 'appResume', listener: () => void): Promise<NativeCallListenerHandle>;
  /** iOS: CallKit đang giữ cuộc gọi này (đổ chuông hoặc đã nghe) */
  hasCall(options: { callId: string }): Promise<{ value: boolean }>;
  /** iOS: token PushKit VoIP hiện tại (hex), "" khi chưa có */
  getVoipToken(): Promise<{ token: string }>;
  /** iOS: bật/tắt nhận VoIP push (tắt khi đăng xuất / phiên hết hạn) */
  setVoipEnabled(options: { enabled: boolean }): Promise<void>;
  /** iOS: 50 sự kiện cuộc gọi gần nhất */
  getCallLog(): Promise<{ entries: NativeCallLogEntry[] }>;
  addListener(eventName: 'callAction', listener: (action: NativeCallAction) => void): Promise<NativeCallListenerHandle>;
  /** iOS: CallKit vừa nhận cuộc gọi (đã báo màn hình cuộc gọi) */
  addListener(eventName: 'callReported', listener: (event: { callId: string }) => void): Promise<NativeCallListenerHandle>;
  /** iOS: PushKit cấp / đổi token VoIP */
  addListener(eventName: 'voipToken', listener: (event: { token: string }) => void): Promise<NativeCallListenerHandle>;
}
