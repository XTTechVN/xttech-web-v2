import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type { AssistantConversationDetail, AssistantConversationSummary, AssistantDraft, AssistantFeedback, AssistantStatus } from '@/types';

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
