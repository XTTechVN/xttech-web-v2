import { isAxiosError } from 'axios';
import api from '@/utils/api';
import { fetchPublicFile } from '@/utils/fetch-public-file';
import { DirectUploadTransferError, uploadDirect } from '@/utils/direct-upload';
import { DIRECT_UPLOAD_ENABLED } from '@/config';
import { abortUpload, signUploadParts } from '@/actions/uploads';
import type { ChatAttachmentUploadInit, DirectUploadSession, UploadedPart, ChatAttachmentUrl, ChatMessageEdit, ChatCallData, ChatCallKind, ChatIceServers, ChatPendingCall, ChatGroupCallState, ChatGroupCallJoined, ChatContact, ChatGuestInvited, ChatConversation, ChatConversationCreated, ChatMuteDuration, ChatGroupCreateInput, ChatKeys, ChatMessage, ChatMessagePage } from '@/types';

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

/** Người tạo nhóm xóa hẳn nhóm cùng toàn bộ tin và tệp; không khôi phục được */
export const deleteChatGroup = async (conversationId: number): Promise<void> => {
  await api.delete(`${BASE}/groups/${conversationId}`);
};

/** Xóa cuộc trò chuyện chỉ ở phía mình; người khác vẫn còn nguyên */
export const clearChatConversation = async (conversationId: number): Promise<void> => {
  await api.delete(`${BASE}/conversations/${conversationId}`);
};

export const leaveChatGroup = async (conversationId: number): Promise<void> => {
  await api.post(`${BASE}/groups/${conversationId}/leave`);
};

/** Trưởng nhóm đặt/gỡ phó nhóm; phó nhóm chỉ đặt thêm phó nhóm */
export const setChatGroupRole = async (conversationId: number, userId: string, role: 'deputy' | 'member'): Promise<ChatConversation> =>
  (await api.put<ChatConversation>(`${BASE}/groups/${conversationId}/members/${userId}/role`, { role })).data;

/** Trưởng nhóm giao quyền cho người khác; người giao thành phó nhóm */
export const transferChatGroupOwner = async (conversationId: number, userId: string): Promise<ChatConversation> =>
  (await api.put<ChatConversation>(`${BASE}/groups/${conversationId}/owner`, { userId })).data;

/** Id người có chung cuộc trò chuyện với mình đang online */
/** Tổng tin chưa đọc của mình ở mọi cuộc trò chuyện */
export const getChatUnread = async (): Promise<number> => (await api.get<{ unread: number }>(`${BASE}/unread`)).data.unread;

export const getChatPresence = async (): Promise<{ online: string[] }> => (await api.get<{ online: string[] }>(`${BASE}/presence`)).data;

/** `attachmentsOnly`: chỉ tin có ảnh/tệp đính kèm (cột ảnh, tệp ở thông tin cuộc trò chuyện) */
export const getChatMessages = async (conversationId: number, before?: number, limit = 30, attachmentsOnly = false): Promise<ChatMessagePage> =>
  (await api.get<ChatMessagePage>(`${BASE}/conversations/${conversationId}/messages`, { params: { before, limit, ...(attachmentsOnly ? { attachmentsOnly: true } : {}) } })).data;

/** Open Graph của link đang soạn (ảnh còn nguyên cỡ); null nếu không lấy được */
export const getChatLinkPreview = async (url: string): Promise<{ title: string; description: string; image: string | null } | null> =>
  (await api.post<{ title: string; description: string; image: string | null } | null>(`${BASE}/link-preview`, { url })).data;

/** `apexCallMessageId`: đây là câu trả lời của APEX cho tin gọi đó (chỉ người gọi đăng được, khi lượt đã xong) */
export const sendChatMessage = async (
  conversationId: number,
  data: { keyVersion: number; nonce: string; ciphertext: string; attachmentId?: number; apexCallMessageId?: number },
): Promise<ChatMessage> => (await api.post<ChatMessage>(`${BASE}/conversations/${conversationId}/messages`, data)).data;

/** Tải bản mã của tệp lên (đã mã hóa ở máy); trả id để gắn vào tin */
export const uploadChatAttachment = async (
  conversationId: number,
  blob: ArrayBuffer,
  options: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {},
): Promise<{ id: number; size: number }> => {
  if (DIRECT_UPLOAD_ENABLED) {
    const direct = await uploadChatAttachmentDirect(conversationId, blob, options);
    if (direct) return direct;
  }
  return uploadChatAttachmentViaApi(conversationId, blob, options);
};

const uploadChatAttachmentViaApi = async (
  conversationId: number,
  blob: ArrayBuffer,
  options: { onProgress?: (percent: number) => void; signal?: AbortSignal },
): Promise<{ id: number; size: number }> => {
  const formData = new FormData();
  formData.append('file', new Blob([blob], { type: 'application/octet-stream' }), 'file.bin');
  const res = await api.post<{ id: number; size: number }>(`${BASE}/conversations/${conversationId}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal: options.signal,
    onUploadProgress: (e) => e.total && options.onProgress?.(Math.round((e.loaded / e.total) * 100)),
  });
  return res.data;
};

export const initChatAttachmentUpload = async (conversationId: number, data: ChatAttachmentUploadInit): Promise<DirectUploadSession> =>
  (await api.post<DirectUploadSession>(`${BASE}/conversations/${conversationId}/attachments/uploads`, data)).data;

export const completeChatAttachmentUpload = async (
  conversationId: number,
  uploadId: string,
  parts: UploadedPart[] | null,
): Promise<{ id: number; size: number }> =>
  (await api.post<{ id: number; size: number }>(`${BASE}/conversations/${conversationId}/attachments/uploads/${uploadId}/complete`, { parts })).data;

/**
 * Đường tải thẳng lên kho. Trả null để nơi gọi lùi về đường qua API khi: máy chủ chưa bật (501) hoặc
 * truyền lên kho lỗi mạng/CORS (đã hủy phiên best-effort). Lỗi nghiệp vụ và lỗi sau complete thì ném ra.
 */
const uploadChatAttachmentDirect = async (
  conversationId: number,
  blob: ArrayBuffer,
  options: { onProgress?: (percent: number) => void; signal?: AbortSignal },
): Promise<{ id: number; size: number } | null> => {
  let session: DirectUploadSession;
  try {
    session = await initChatAttachmentUpload(conversationId, { fileName: 'file.bin', size: blob.byteLength, contentType: 'application/octet-stream' });
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 501) return null;
    throw error;
  }
  let parts: UploadedPart[] | null;
  try {
    parts = await uploadDirect({
      data: new Blob([blob], { type: 'application/octet-stream' }),
      fileName: 'file.bin',
      session,
      signParts: async (uploadId, partNumbers) => (await signUploadParts(uploadId, partNumbers)).parts,
      onProgress: options.onProgress,
      signal: options.signal,
    });
  } catch (error) {
    abortUpload(session.uploadId).catch(() => undefined);
    if (error instanceof DirectUploadTransferError) return null;
    throw error;
  }
  try {
    return await completeChatAttachmentUpload(conversationId, session.uploadId, parts);
  } catch (error) {
    if (chatErrorCode(error) !== 'UPLOAD_INCOMPLETE') throw error;
    return completeChatAttachmentUpload(conversationId, session.uploadId, parts);
  }
};

/** Xin link ký tạm (600 giây) để tải bản mã thẳng từ kho tệp */
export const getChatAttachmentUrl = async (attachmentId: number): Promise<ChatAttachmentUrl> =>
  (await api.get<ChatAttachmentUrl>(`${BASE}/attachments/${attachmentId}/url`)).data;

/**
 * Tải bản mã: ưu tiên link ký tạm (fetch thuần, không token); lùi về route cũ có token khi
 * máy chủ chưa bật tải trực tiếp (501) hoặc tải từ kho lỗi mạng/CORS/HTTP. 404/401/403 của /url thì ném lỗi.
 */
export const getChatAttachment = async (attachmentId: number): Promise<ArrayBuffer> => {
  let direct: ChatAttachmentUrl;
  try {
    direct = await getChatAttachmentUrl(attachmentId);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 501) return getChatAttachmentViaApi(attachmentId);
    throw error;
  }
  try {
    return await fetchPublicFile(direct.url, 'arrayBuffer');
  } catch {
    return getChatAttachmentViaApi(attachmentId);
  }
};

const getChatAttachmentViaApi = async (attachmentId: number): Promise<ArrayBuffer> =>
  (await api.get<ArrayBuffer>(`${BASE}/attachments/${attachmentId}`, { responseType: 'arraybuffer' })).data;

/** Mã lỗi máy chủ trả về (details.code), rỗng nếu không có */
export const chatErrorCode = (error: unknown): string => (isAxiosError(error) ? (error.response?.data?.details?.code ?? '') : '');

/** Tắt thông báo đẩy của một cuộc trò chuyện (riêng mình) trong một khoảng; tin vẫn tới và vẫn tính chưa đọc */
export const setChatMute = async (conversationId: number, duration: ChatMuteDuration): Promise<{ duration: ChatMuteDuration; mutedUntil: string | null }> =>
  (await api.put(`${BASE}/conversations/${conversationId}/mute`, { duration })).data;

export const clearChatMute = async (conversationId: number): Promise<void> => {
  await api.delete(`${BASE}/conversations/${conversationId}/mute`);
};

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

export const getChatIceServers = async (): Promise<ChatIceServers> => (await api.get<ChatIceServers>(`${BASE}/calls/ice-servers`)).data;

/** Cuộc gọi đang đổ chuông tới mình (nếu có): app dùng khi mở lên hoặc quay lại giữa lúc có người gọi */
export const getPendingChatCall = async (): Promise<{ call: ChatPendingCall | null }> => (await api.get<{ call: ChatPendingCall | null }>(`${BASE}/calls/pending`)).data;

/** Gửi tín hiệu cuộc gọi tới người còn lại của cuộc 1-1 (máy chủ chỉ chuyển tiếp) */
export const sendChatCallSignal = async (conversationId: number, data: { callId: string; kind: ChatCallKind; video?: boolean; data?: ChatCallData }): Promise<void> => {
  await api.post(`${BASE}/conversations/${conversationId}/calls/signal`, data);
};

export const getChatGroupCall = async (conversationId: number): Promise<ChatGroupCallState> =>
  (await api.get<ChatGroupCallState>(`${BASE}/conversations/${conversationId}/group-call`)).data;

/** Vào cuộc gọi nhóm; chưa có cuộc thì mở cuộc mới bằng khóa (đã mã hóa) gửi kèm */
export const joinChatGroupCall = async (conversationId: number, data: { video: boolean; keyVersion: number; nonce: string; ciphertext: string }): Promise<ChatGroupCallJoined> =>
  (await api.post<ChatGroupCallJoined>(`${BASE}/conversations/${conversationId}/group-call`, data)).data;

export const leaveChatGroupCall = async (conversationId: number): Promise<void> => {
  await api.post(`${BASE}/conversations/${conversationId}/group-call/leave`);
};

/** Báo trạng thái kết nối của cuộc gọi (ICE, đường nối, RTT, mất gói) để máy chủ ghi log dò lỗi; lỗi mạng bỏ qua */
export const reportChatCallDiagnostic = async (data: { callId: string; event: string; detail?: Record<string, unknown> }): Promise<void> => {
  await api.post(`${BASE}/calls/diagnostics`, data);
};

export const updateChatMessage = async (conversationId: number, messageId: number, data: { keyVersion: number; nonce: string; ciphertext: string }): Promise<ChatMessage> =>
  (await api.put<ChatMessage>(`${BASE}/conversations/${conversationId}/messages/${messageId}`, data)).data;

export const recallChatMessage = async (conversationId: number, messageId: number): Promise<ChatMessage> =>
  (await api.delete<ChatMessage>(`${BASE}/conversations/${conversationId}/messages/${messageId}`)).data;

/** Thả, đổi hoặc gỡ (emoji = null) cảm xúc của mình; chọn lại đúng cảm xúc đang có cũng là gỡ */
export const reactChatMessage = async (conversationId: number, messageId: number, emoji: string | null): Promise<ChatMessage> =>
  (await api.put<ChatMessage>(`${BASE}/conversations/${conversationId}/messages/${messageId}/reaction`, { emoji })).data;

export const getChatMessageEdits = async (conversationId: number, messageId: number): Promise<ChatMessageEdit[]> =>
  (await api.get<ChatMessageEdit[]>(`${BASE}/conversations/${conversationId}/messages/${messageId}/edits`)).data;

/** Báo máy này đã nhận tin tới mới nhất (một cuộc, hoặc mọi cuộc nếu bỏ trống) */
export const sendChatTyping = async (conversationId: number): Promise<void> => {
  await api.post(`${BASE}/conversations/${conversationId}/typing`);
};

export const markChatDelivered = async (conversationId?: number): Promise<void> => {
  await api.post(`${BASE}/delivered`, null, { params: conversationId ? { conversationId } : undefined });
};

export * from './push';
