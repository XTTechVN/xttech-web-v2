import queryClient from '@/utils/query';

const STUDIO_CATALOG_QUERY_KEYS = ['profile-bars', 'glasses', 'accessories-list', 'accessories', 'accessory-combos-list'];
const FRESH_MS = 30_000;

/**
 * Gọi trước khi mở Studio. Giữ danh mục vừa tải; bỏ hẳn bản đã cũ hoặc đã bị vô hiệu (vừa sửa danh mục),
 * vì Studio dùng danh sách cũ sẽ tự thay thanh đang chọn bằng mặc định.
 */
export function resetStudioCatalogCache() {
  const now = Date.now();
  for (const key of STUDIO_CATALOG_QUERY_KEYS) {
    queryClient.removeQueries({
      queryKey: [key],
      predicate: (query) => query.state.isInvalidated || now - query.state.dataUpdatedAt > FRESH_MS,
    });
  }
}
