/** Hành động người dùng chọn trên thông báo/giao diện cuộc gọi đến của app Android (plugin native `NativeCall`) */
export type NativeCallActionName = 'answer' | 'decline' | 'open' | 'none';

export interface NativeCallAction {
  action: NativeCallActionName;
  callId?: string;
  conversationId?: number;
  video?: boolean;
  fromName?: string;
}

export interface NativeCallPlugin {
  /** Native trả hành động đang chờ rồi xóa; quá 60 giây thì coi như không có */
  getPendingAction(): Promise<NativeCallAction>;
  /** Cho native biết địa chỉ API (không gồm /api/v1) để nút Từ chối báo được cho người gọi khi app tắt */
  configure(options: { apiBaseUrl: string }): Promise<void>;
  /** Tắt thông báo và chuông native của cuộc gọi */
  cancelCall(options: { callId: string }): Promise<void>;
  /** App đang mở có cuộc gọi đến: chuông hệ thống + rung theo chế độ Chuông / Rung / Im lặng của máy */
  startRinging(): Promise<void>;
  stopRinging(): Promise<void>;
  canUseFullScreenIntent(): Promise<{ value: boolean }>;
  openFullScreenIntentSettings(): Promise<void>;
  addListener(eventName: 'callAction', listener: (action: NativeCallAction) => void): Promise<{ remove: () => Promise<void> | void }>;
}
