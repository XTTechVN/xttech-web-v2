import type { ProgressMatrixItem, ProgressStepCode, ProjectDoorPosition } from '@/types';
import { FULL_STATUS_ORDER } from './production-labels';

export interface BlockingOrderGroup {
  orderId: number;
  orderCode: string;
  /** Mọi cửa cùng lệnh (kể cả cửa chưa được chọn) */
  doors: { positionId: number; positionCode: string }[];
  /** Mã cửa đang được chọn để lùi thuộc lệnh này */
  selectedCodes: string[];
  /** true khi người dùng đã chọn đủ mọi cửa của lệnh */
  isComplete: boolean;
}

/** Lùi xuống dưới "Xong xưởng" thì cửa thuộc lệnh còn hiệu lực phải đi theo cả lệnh. */
function revertsBelowFactoryDone(targetStep: ProgressStepCode | ''): boolean {
  if (!targetStep) return false;
  return FULL_STATUS_ORDER.indexOf(targetStep) < FULL_STATUS_ORDER.indexOf('factory_done');
}

/** Gom các cửa đang chọn theo lệnh sản xuất còn hiệu lực của chúng. */
function groupSelectedByOrder(
  selectedPositions: ProjectDoorPosition[],
  matrixItems: ProgressMatrixItem[],
): BlockingOrderGroup[] {
  const itemByPosition = new Map(matrixItems.map((item) => [item.positionId, item]));
  const selectedIds = new Set(selectedPositions.map((p) => p.id));
  const groups = new Map<number, BlockingOrderGroup>();
  selectedPositions.forEach((pos) => {
    const item = itemByPosition.get(pos.id);
    if (!item || item.productionOrderId == null) return;
    const orderId = item.productionOrderId;
    let group = groups.get(orderId);
    if (!group) {
      const doors = matrixItems
        .filter((m) => m.productionOrderId === orderId)
        .map((m) => ({ positionId: m.positionId, positionCode: m.positionCode }));
      group = {
        orderId,
        orderCode: item.productionOrderCode ?? `#${orderId}`,
        doors,
        selectedCodes: [],
        isComplete: doors.every((d) => selectedIds.has(d.positionId)),
      };
      groups.set(orderId, group);
    }
    group.selectedCodes.push(pos.code);
  });
  return Array.from(groups.values());
}

/**
 * Lệnh mà người dùng mới chọn MỘT PHẦN cửa: chưa lùi được, phải chọn thêm các cửa còn lại
 * (hoặc hủy cả lệnh). Rỗng nếu lùi được.
 */
export function resolveBlockingOrders(
  selectedPositions: ProjectDoorPosition[],
  matrixItems: ProgressMatrixItem[],
  targetStep: ProgressStepCode | '',
): BlockingOrderGroup[] {
  if (!revertsBelowFactoryDone(targetStep)) return [];
  return groupSelectedByOrder(selectedPositions, matrixItems).filter((g) => !g.isComplete);
}

/** Lệnh đã được chọn ĐỦ mọi cửa: backend sẽ tự hủy lệnh khi lùi. */
export function resolveFullyCoveredOrders(
  selectedPositions: ProjectDoorPosition[],
  matrixItems: ProgressMatrixItem[],
  targetStep: ProgressStepCode | '',
): BlockingOrderGroup[] {
  if (!revertsBelowFactoryDone(targetStep)) return [];
  return groupSelectedByOrder(selectedPositions, matrixItems).filter((g) => g.isComplete);
}

/** Mã lệnh nào đã được chọn đủ cửa (dùng để dọn trạng thái xung đột khi chọn thêm). */
export function listFullyCoveredOrderIds(
  selectedIds: number[],
  matrixItems: ProgressMatrixItem[],
): Set<number> {
  const selected = new Set(selectedIds);
  const byOrder = new Map<number, boolean>();
  matrixItems.forEach((m) => {
    if (m.productionOrderId == null) return;
    const prev = byOrder.get(m.productionOrderId) ?? true;
    byOrder.set(m.productionOrderId, prev && selected.has(m.positionId));
  });
  const covered = new Set<number>();
  byOrder.forEach((full, orderId) => {
    if (full) covered.add(orderId);
  });
  return covered;
}
