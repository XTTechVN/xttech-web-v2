import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type {
  AssistantAttachment,
  AssistantConversationDetail,
  AssistantConversationSummary,
  AssistantDraft,
  AssistantDrawingRead,
  AssistantDrawingReadPayload,
  AssistantDrawingTextPayload,
  AssistantDrawingTextView,
  AssistantFeedback,
  AssistantStatus,
} from '@/types';

const BASE = '/api/v1/assistant';

export const getAssistantStatus = async (): Promise<AssistantStatus> => {
  const response = await api.get(`${BASE}/status`);
  return response.data;
};

export const getAssistantConversations = async (params: {
  limit: number;
  offset: number;
}): Promise<BaseResponseWithPagination<AssistantConversationSummary>> => {
  const response = await api.get(`${BASE}/conversations`, { params });
  return response.data;
};

export const getAssistantConversation = async (id: string): Promise<AssistantConversationDetail> => {
  const response = await api.get(`${BASE}/conversations/${id}`);
  return response.data;
};

export const deleteAssistantConversation = async (id: string): Promise<void> => {
  await api.delete(`${BASE}/conversations/${id}`);
};

export const confirmAssistantDraft = async (id: string): Promise<AssistantDraft> => {
  const response = await api.post(`${BASE}/drafts/${id}/confirm`);
  return response.data;
};

export const cancelAssistantDraft = async (id: string): Promise<AssistantDraft> => {
  const response = await api.post(`${BASE}/drafts/${id}/cancel`);
  return response.data;
};

export const updateAssistantFeedback = async (messageId: number, body: AssistantFeedback): Promise<AssistantFeedback> => {
  const response = await api.put(`${BASE}/messages/${messageId}/feedback`, body);
  return response.data;
};

export const uploadAssistantAttachment = async (
  file: File,
  options: { signal?: AbortSignal; onProgress?: (percent: number) => void } = {},
): Promise<AssistantAttachment> => {
  const form = new FormData();
  form.append('file', file);
  const response = await api.post(`${BASE}/attachments`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal: options.signal,
    onUploadProgress: (event) => {
      if (event.total) options.onProgress?.(Math.round((event.loaded / event.total) * 100));
    },
  });
  return response.data;
};

export const deleteAssistantAttachment = async (id: string): Promise<void> => {
  await api.delete(`${BASE}/attachments/${id}`);
};

/** Tệp có xác thực nên không dùng được thẻ img trỏ thẳng: tải về dạng blob */
export const getAssistantAttachmentBlob = async (id: string): Promise<Blob> => {
  const response = await api.get(`${BASE}/attachments/${id}/content`, { responseType: 'blob' });
  return response.data;
};

/** Phân loại trang bản vẽ bằng lớp chữ (không gọi model); trả theo đúng thứ tự trang đã gửi */
export const createDrawingTexts = async (
  payload: AssistantDrawingTextPayload,
  signal?: AbortSignal,
): Promise<AssistantDrawingTextView[]> => {
  const response = await api.post(`${BASE}/drawing-texts`, payload, { signal });
  return response.data;
};

/** Đọc một ảnh của bản vẽ cửa; cùng tệp, trang, mã thì máy chủ trả bản đã đọc */
export const createDrawingRead = async (
  payload: AssistantDrawingReadPayload,
  image: Blob,
  signal?: AbortSignal,
): Promise<AssistantDrawingRead> => {
  const form = new FormData();
  form.append('payload', JSON.stringify(payload));
  form.append('file', image, `page-${payload.pageNumber}.jpg`);
  const response = await api.post(`${BASE}/drawing-reads`, form, { signal });
  return response.data;
};
