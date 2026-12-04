import { isAxiosError } from 'axios';
import api from '@/utils/api';
import type { ChatContact, ChatGuestInvited, ChatConversation, ChatConversationCreated, ChatGroupCreateInput, ChatKeys, ChatMessage, ChatMessagePage } from '@/types';

const BASE = '/api/v1/chat';

/** Chưa đặt mã chat thì trả null (máy chủ trả 404 với mã CHAT_NOT_SETUP) */
export const getMyChatKeys = async (): Promise<ChatKeys | null> => {
  try {
    return (await api.get<ChatKeys>(`${BASE}/keys/me`)).data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.data?.details?.code === 'CHAT_NOT_SETUP') return null;
    throw error;
  }
};

export const createMyChatKeys = async (data: ChatKeys): Promise<ChatKeys> => (await api.put<ChatKeys>(`${BASE}/keys/me`, data)).data;

export const resetMyChatKeys = async (data: ChatKeys): Promise<ChatKeys> => (await api.post<ChatKeys>(`${BASE}/keys/me/reset`, data)).data;

export const getChatContacts = async (search?: string): Promise<ChatContact[]> =>
  (await api.get<ChatContact[]>(`${BASE}/contacts`, { params: search ? { search } : undefined })).data;

export const getChatConversations = async (): Promise<ChatConversation[]> => (await api.get<ChatConversation[]>(`${BASE}/conversations`)).data;

export const createChatConversation = async (data: { peerId: string; wrappedKeyForMe: string; wrappedKeyForPeer: string }): Promise<ChatConversationCreated> =>
  (await api.post<ChatConversationCreated>(`${BASE}/conversations`, data)).data;

export const createChatGroup = async (data: ChatGroupCreateInput): Promise<ChatConversation> =>
  (await api.post<ChatConversation>(`${BASE}/groups`, data)).data;

export const addChatGroupMembers = async (conversationId: number, members: { userId: string; wrappedKey: string }[]): Promise<ChatConversation> =>
  (await api.post<ChatConversation>(`${BASE}/groups/${conversationId}/members`, { members })).data;

/** Người tạo nhóm đổi tên và/hoặc ảnh nhóm (multipart); chỉ gửi phần đổi */
export const updateChatGroup = async (conversationId: number, data: { name?: string }, avatar?: File | null): Promise<ChatConversation> => {
  const formData = new FormData();
  formData.append('data', JSON.stringify(data));
  if (avatar) formData.append('file', avatar);
  return (await api.put<ChatConversation>(`${BASE}/groups/${conversationId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};

export const removeChatGroupMember = async (conversationId: number, userId: string): Promise<ChatConversation> =>
  (await api.delete<ChatConversation>(`${BASE}/groups/${conversationId}/members/${userId}`)).data;

export const leaveChatGroup = async (conversationId: number): Promise<void> => {
  await api.post(`${BASE}/groups/${conversationId}/leave`);
};

export const getChatMessages = async (conversationId: number, before?: number, limit = 30): Promise<ChatMessagePage> =>
  (await api.get<ChatMessagePage>(`${BASE}/conversations/${conversationId}/messages`, { params: { before, limit } })).data;

export const sendChatMessage = async (conversationId: number, data: { keyVersion: number; nonce: string; ciphertext: string }): Promise<ChatMessage> =>
  (await api.post<ChatMessage>(`${BASE}/conversations/${conversationId}/messages`, data)).data;

export const markChatRead = async (conversationId: number, lastMessageId: number): Promise<void> => {
  await api.post(`${BASE}/conversations/${conversationId}/read`, { lastMessageId });
};

export const createChatGuestRoom = async (data: { name: string; wrappedKeyForMe: string }): Promise<ChatConversation> =>
  (await api.post<ChatConversation>(`${BASE}/guest-rooms`, data)).data;

export const inviteChatGuest = async (conversationId: number, data: { displayName: string; phone: string; wrappedKeyForGuest: string }): Promise<ChatGuestInvited> =>
  (await api.post<ChatGuestInvited>(`${BASE}/guest-rooms/${conversationId}/guests`, data)).data;

export const relinkChatGuest = async (conversationId: number, guestId: number, wrappedKeyForGuest: string): Promise<ChatGuestInvited> =>
  (await api.post<ChatGuestInvited>(`${BASE}/guest-rooms/${conversationId}/guests/${guestId}/relink`, { wrappedKeyForGuest })).data;

export const revokeChatGuest = async (conversationId: number, guestId: number): Promise<void> => {
  await api.delete(`${BASE}/guest-rooms/${conversationId}/guests/${guestId}`);
};
