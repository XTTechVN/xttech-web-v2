// Khách vào phòng chat bằng link mời + OTP: không đăng nhập, không dùng token/cookie của hệ thống, chỉ phiên khách trong header
import axios from 'axios';
import { BASE_API_URL } from '@/config';
import type { ChatGroupCallJoined, ChatGroupCallState, ChatMessage, ChatMessageEdit, ChatMessagePage, ChatReceipt, GuestInviteView, GuestPerson, GuestRoomInfo, GuestVerified } from '@/types';

const BASE = '/api/v1/chat-guest';
const client = axios.create({ baseURL: BASE_API_URL, headers: { 'Content-Type': 'application/json' } });
type GuestCipher = { keyVersion: number; nonce: string; ciphertext: string };
const session = (token: string) => ({ headers: { 'X-Guest-Session': token } });

export const getGuestInvite = async (code: string): Promise<GuestInviteView> => (await client.get<GuestInviteView>(`${BASE}/invites/${code}`)).data;

export const sendGuestOtp = async (code: string): Promise<void> => {
  await client.post(`${BASE}/invites/${code}/otp`);
};

export const verifyGuestOtp = async (code: string, otp: string): Promise<GuestVerified> =>
  (await client.post<GuestVerified>(`${BASE}/invites/${code}/verify`, { otp })).data;

export const getGuestRoom = async (token: string): Promise<GuestRoomInfo> => (await client.get<GuestRoomInfo>(`${BASE}/me`, session(token))).data;

export const getGuestPeople = async (token: string): Promise<GuestPerson[]> => (await client.get<GuestPerson[]>(`${BASE}/people`, session(token))).data;

export const getGuestMessages = async (token: string, before?: number, attachmentsOnly = false): Promise<ChatMessagePage> =>
  (await client.get<ChatMessagePage>(`${BASE}/messages`, { ...session(token), params: { before, limit: 30, ...(attachmentsOnly ? { attachmentsOnly: true } : {}) } })).data;

export const sendGuestMessage = async (token: string, data: GuestCipher & { attachmentId?: number }): Promise<ChatMessage> =>
  (await client.post<ChatMessage>(`${BASE}/messages`, data, session(token))).data;

export const updateGuestMessage = async (token: string, messageId: number, data: GuestCipher): Promise<ChatMessage> =>
  (await client.put<ChatMessage>(`${BASE}/messages/${messageId}`, data, session(token))).data;

export const recallGuestMessage = async (token: string, messageId: number): Promise<ChatMessage> =>
  (await client.delete<ChatMessage>(`${BASE}/messages/${messageId}`, session(token))).data;

export const reactGuestMessage = async (token: string, messageId: number, emoji: string): Promise<ChatMessage> =>
  (await client.put<ChatMessage>(`${BASE}/messages/${messageId}/reaction`, { emoji }, session(token))).data;

export const getGuestMessageEdits = async (token: string, messageId: number): Promise<ChatMessageEdit[]> =>
  (await client.get<ChatMessageEdit[]>(`${BASE}/messages/${messageId}/edits`, session(token))).data;

export const uploadGuestAttachment = async (
  token: string,
  cipher: ArrayBuffer,
  { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal },
): Promise<{ id: number }> => {
  const form = new FormData();
  form.append('file', new Blob([cipher]), 'file.bin');
  const { data } = await client.post<{ id: number }>(`${BASE}/attachments`, form, {
    headers: { 'X-Guest-Session': token, 'Content-Type': 'multipart/form-data' },
    signal,
    onUploadProgress: (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)),
  });
  return data;
};

export const sendGuestTyping = async (token: string): Promise<void> => {
  await client.post(`${BASE}/typing`, undefined, session(token));
};

export const markGuestRead = async (token: string, lastMessageId: number): Promise<void> => {
  await client.post(`${BASE}/read`, { lastMessageId }, session(token));
};

export const getGuestReceipts = async (token: string): Promise<ChatReceipt[]> => (await client.get<ChatReceipt[]>(`${BASE}/receipts`, session(token))).data;

export const getGuestAttachment = async (token: string, attachmentId: number): Promise<ArrayBuffer> =>
  (await client.get<ArrayBuffer>(`${BASE}/attachments/${attachmentId}`, { ...session(token), responseType: 'arraybuffer' })).data;

export const getGuestGroupCall = async (token: string): Promise<ChatGroupCallState> => (await client.get<ChatGroupCallState>(`${BASE}/group-call`, session(token))).data;

export const joinGuestGroupCall = async (token: string, data: GuestCipher & { video: boolean }): Promise<ChatGroupCallJoined> =>
  (await client.post<ChatGroupCallJoined>(`${BASE}/group-call`, data, session(token))).data;

export const leaveGuestGroupCall = async (token: string): Promise<void> => {
  await client.post(`${BASE}/group-call/leave`, undefined, session(token));
};

/** Mã lỗi máy chủ trả về (details.code), rỗng nếu không có */
export const guestErrorCode = (error: unknown): string => (axios.isAxiosError(error) ? (error.response?.data?.details?.code ?? '') : '');
export const guestErrorStatus = (error: unknown): number => (axios.isAxiosError(error) ? (error.response?.status ?? 0) : 0);
