import api from '@/utils/api';

/** Chủ doanh nghiệp xóa vĩnh viễn doanh nghiệp đang đăng nhập (máy chủ lấy org từ token) */
export const deleteMyOrganization = async (confirmName: string): Promise<{ filesComplete: boolean }> =>
  (await api.delete('/api/v1/organization', { data: { confirmName } })).data;
