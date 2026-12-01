import { useCallback } from 'react';
import { useMeStore } from '@/stores';

/**
 * Danh mục dùng chung hỗ trợ Copy-on-Write + Shadowing:
 * không khóa Sửa/Xóa theo `isSystem` đối với doanh nghiệp có quyền; giữ `isPlatformAdmin` cho xử lý riêng nền tảng.
 */
export function useCatalogReadOnly() {
  const isPlatformAdmin = useMeStore((s) => !!s.me?.isPlatformAdmin);
  const isReadOnly = useCallback((item?: { isSystem?: boolean | null } | null) => {
    void item;
    return false;
  }, []);
  return { isReadOnly, isPlatformAdmin };
}
