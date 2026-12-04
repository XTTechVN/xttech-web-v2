import api from '@/utils/api';
import type {
  PositionPreviewPendingParams,
  PositionPreviewPendingResponse,
  PositionPreviewUploadResult,
} from '@/types';

export const getPendingPositionPreviews = async (
  projectId: number,
  params?: PositionPreviewPendingParams,
): Promise<PositionPreviewPendingResponse> => {
  const response = await api.get(`/api/v1/projects/${projectId}/position-previews/pending`, {
    params,
    // positionIds lặp: positionIds=1&positionIds=2 (không dùng dạng mảng [] mặc định)
    paramsSerializer: { indexes: null },
  });
  const { items, meta } = response.data;
  return { items: items || [], meta: { total: meta?.total ?? 0, next: meta?.next ?? false } };
};

export const uploadPositionPreviewImage = async (
  projectId: number,
  positionId: number,
  file: Blob,
  expectedHash: string,
): Promise<PositionPreviewUploadResult> => {
  const formData = new FormData();
  formData.append('file', file, `position-${positionId}.png`);
  formData.append('expectedHash', expectedHash);
  const response = await api.put(
    `/api/v1/projects/${projectId}/positions/${positionId}/preview-image`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return response.data;
};
