import api from '@/utils/api';

export type CatalogKind =
  | 'brand'
  | 'series'
  | 'profile-bar'
  | 'profile-section'
  | 'brand-color'
  | 'glass-category'
  | 'glass'
  | 'door'
  | 'accessory-category'
  | 'accessory'
  | 'combo'
  | 'brass-ornament'
  | 'brass-pattern';

export interface CatalogRestoreResponse {
  status: 'hard_deleted' | 'detached_for_history' | 'unhidden';
  restoredId: number;
  detachedId?: number | null;
}

/** Khôi phục bản ghi danh mục đã tùy chỉnh về mặc định nền tảng */
export const restoreCatalogItem = async (kind: CatalogKind, id: number): Promise<CatalogRestoreResponse> => {
  const response = await api.post<CatalogRestoreResponse>(`/api/v1/catalog/${kind}/${id}/restore-default`);
  return response.data;
};
