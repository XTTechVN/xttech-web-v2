import type { AccessoryBOMItem, CornerJointBOM } from '@/types';

const normalizeCode = (code: string | null | undefined) => (code ?? '').trim().toUpperCase();

/**
 * Vị trí các dòng phụ kiện trùng (id hoặc mã) với một dòng ke đã cấu hình: backend chỉ tính tiền
 * một lần ở dòng ke. Chỉ dùng để ghi chú trên giao diện, không dùng để tự cộng tiền.
 */
export const findUncountedAccessoryIndexes = (
  joints: CornerJointBOM[],
  accessories: AccessoryBOMItem[],
): Set<number> => {
  const configured = joints.filter((j) => j.isConfigured);
  const ids = new Set(configured.map((j) => j.accessoryId).filter(Boolean));
  const codes = new Set(configured.map((j) => normalizeCode(j.accessoryCode)).filter(Boolean));
  const result = new Set<number>();
  accessories.forEach((item, index) => {
    const code = normalizeCode(item.code);
    if ((item.accessoryId && ids.has(item.accessoryId)) || (code && codes.has(code))) result.add(index);
  });
  return result;
};
