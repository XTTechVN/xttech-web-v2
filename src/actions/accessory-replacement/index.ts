import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type {
  ReplacementApplyRequest,
  ReplacementDetail,
  ReplacementListItem,
  ReplacementPreview,
  ReplacementQueryParams,
  ReplacementRequest,
} from '@/types';

const BASE = '/api/v1/accessory-replacements';

/** Xem trước, không ghi DB */
export const previewAccessoryReplacement = async (data: ReplacementRequest): Promise<ReplacementPreview> => {
  try {
    const response = await api.post(`${BASE}/preview`, data);
    return response.data;
  } catch (error) {
    console.warn('API error previewAccessoryReplacement', error);
    throw error;
  }
};

export const createAccessoryReplacement = async (data: ReplacementApplyRequest): Promise<ReplacementDetail> => {
  try {
    const response = await api.post(BASE, data);
    return response.data;
  } catch (error) {
    console.warn('API error createAccessoryReplacement', error);
    throw error;
  }
};

export const getAccessoryReplacements = async (
  params?: ReplacementQueryParams,
): Promise<BaseResponseWithPagination<ReplacementListItem>> => {
  try {
    const response = await api.get(BASE, { params });
    const { items, meta } = response.data;
    return {
      items: items || [],
      meta: {
        total: meta?.total ?? 0,
        offset: meta?.offset ?? 0,
        limit: meta?.limit ?? 10,
        next: meta?.next ?? false,
      },
    };
  } catch (error) {
    console.warn('API error getAccessoryReplacements', error);
    throw error;
  }
};

export const getAccessoryReplacement = async (id: number): Promise<ReplacementDetail> => {
  try {
    const response = await api.get(`${BASE}/${id}`);
    return response.data;
  } catch (error) {
    console.warn('API error getAccessoryReplacement', error);
    throw error;
  }
};

export const revertAccessoryReplacement = async (id: number): Promise<ReplacementDetail> => {
  try {
    const response = await api.post(`${BASE}/${id}/revert`);
    return response.data;
  } catch (error) {
    console.warn('API error revertAccessoryReplacement', error);
    throw error;
  }
};
