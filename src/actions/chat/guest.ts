// Khách vào phòng chat bằng link mời + OTP: không đăng nhập, không dùng token/cookie của hệ thống, chỉ phiên khách trong header
import axios from 'axios';
import { BASE_API_URL } from '@/config';
import type { ChatMessage, ChatMessagePage, GuestInviteView, GuestPerson, GuestRoomInfo, GuestVerified } from '@/types';

const BASE = '/api/v1/chat-guest';
const client = axios.create({ baseURL: BASE_API_URL, headers: { 'Content-Type': 'application/json' } });
const session = (token: string) => ({ headers: { 'X-Guest-Session': token } });

export const getGuestInvite = async (code: string): Promise<GuestInviteView> => (await client.get<GuestInviteView>(`${BASE}/invites/${code}`)).data;

export const sendGuestOtp = async (code: string): Promise<void> => {
  await client.post(`${BASE}/invites/${code}/otp`);
};

export const verifyGuestOtp = async (code: string, otp: string): Promise<GuestVerified> =>
  (await client.post<GuestVerified>(`${BASE}/invites/${code}/verify`, { otp })).data;

export const getGuestRoom = async (token: string): Promise<GuestRoomInfo> => (await client.get<GuestRoomInfo>(`${BASE}/me`, session(token))).data;

export const getGuestPeople = async (token: string): Promise<GuestPerson[]> => (await client.get<GuestPerson[]>(`${BASE}/people`, session(token))).data;

export const getGuestMessages = async (token: string, before?: number): Promise<ChatMessagePage> =>
  (await client.get<ChatMessagePage>(`${BASE}/messages`, { ...session(token), params: { before, limit: 30 } })).data;

export const sendGuestMessage = async (token: string, data: { keyVersion: number; nonce: string; ciphertext: string }): Promise<ChatMessage> =>
  (await client.post<ChatMessage>(`${BASE}/messages`, data, session(token))).data;

export const getGuestAttachment = async (token: string, attachmentId: number): Promise<ArrayBuffer> =>
  (await client.get<ArrayBuffer>(`${BASE}/attachments/${attachmentId}`, { ...session(token), responseType: 'arraybuffer' })).data;

/** Mã lỗi máy chủ trả về (details.code), rỗng nếu không có */
export const guestErrorCode = (error: unknown): string => (axios.isAxiosError(error) ? (error.response?.data?.details?.code ?? '') : '');
export const guestErrorStatus = (error: unknown): number => (axios.isAxiosError(error) ? (error.response?.status ?? 0) : 0);
