import api from '@/utils/api';
import type { ChatPushDeviceInput } from '@/types';

const PUSH_DEVICES_URL = '/api/v1/chat/push-devices';

/** Đăng ký (hoặc chuyển) token thông báo đẩy của máy này cho người đang đăng nhập */
export const registerPushDevice = async (data: ChatPushDeviceInput): Promise<void> => {
  await api.post(PUSH_DEVICES_URL, data);
};

/** Huỷ token của chính mình (máy chủ chỉ xóa token thuộc người gọi) */
export const unregisterPushDevice = async (token: string): Promise<void> => {
  await api.delete(PUSH_DEVICES_URL, { data: { token } });
};
