import { useCallback } from 'react';
import { useMeStore } from '@/stores';

// Danh mục dùng chung nằm ở org `system`: quản trị nền tảng sửa trực tiếp, doanh nghiệp chỉ xem hoặc nhân bản về để chỉnh
export function useCatalogReadOnly() {
  const isPlatformAdmin = useMeStore((s) => !!s.me?.isPlatformAdmin);
  const isReadOnly = useCallback((item?: { isSystem?: boolean | null } | null) => !!item?.isSystem && !isPlatformAdmin, [isPlatformAdmin]);
  return { isReadOnly, isPlatformAdmin };
}
