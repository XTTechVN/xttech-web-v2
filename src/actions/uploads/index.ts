import api from '@/utils/api';
import type { UploadPartUrls } from '@/types';

const BASE = '/api/v1/uploads';

/** Ký thêm các phần (tối đa 20 số/lần) của phiên tải lên nhiều phần; URL hiệu lực 1 giờ */
export const signUploadParts = async (uploadId: string, partNumbers: number[]): Promise<UploadPartUrls> =>
  (await api.post<UploadPartUrls>(`${BASE}/${uploadId}/parts`, { partNumbers })).data;

/** Hủy phiên tải lên (xóa phần đã tải) */
export const abortUpload = async (uploadId: string): Promise<void> => {
  await api.delete(`${BASE}/${uploadId}`);
};
