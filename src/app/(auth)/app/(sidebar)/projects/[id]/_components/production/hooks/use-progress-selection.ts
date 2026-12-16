'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { ProgressMatrixItem, ProgressStepCode, ProjectDoorPosition } from '@/types';
import {
  FULL_STATUS_ORDER,
  listFullyCoveredOrderIds,
  mapToStandardProgressStep,
  resolveBlockingOrders,
} from '../utils';

interface UseProgressSelectionParams {
  positions: ProjectDoorPosition[];
  matrixItems: ProgressMatrixItem[];
  matrixItemMap: Map<number, ProgressMatrixItem>;
  getDoorStatus: (pos: ProjectDoorPosition) => string;
}

/**
 * Chọn cửa ở tab Tiến độ hằng ngày + trạng thái "xung đột lệnh":
 * khi lùi lẻ một phần cửa của lệnh sản xuất, các cửa cùng lệnh được bôi đỏ và cho chọn ở mọi mốc.
 */
export function useProgressSelection({
  positions,
  matrixItems,
  matrixItemMap,
  getDoorStatus,
}: UseProgressSelectionParams) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [conflictIds, setConflictIds] = useState<number[]>([]);

  const stepOf = (pos: ProjectDoorPosition): ProgressStepCode =>
    mapToStandardProgressStep(getDoorStatus(pos));

  const selectedPositions = useMemo(
    () => positions.filter((p) => selectedIds.includes(p.id)),
    [positions, selectedIds],
  );

  // Mốc tiến xa nhất / lùi xa nhất trong các cửa đang chọn (chọn một mốc thì hai giá trị bằng nhau)
  const { selectedStep, lowestStep } = useMemo(() => {
    const indexes = selectedPositions.map((p) =>
      FULL_STATUS_ORDER.indexOf(mapToStandardProgressStep(getDoorStatus(p))),
    );
    if (indexes.length === 0) return { selectedStep: null, lowestStep: null };
    return {
      selectedStep: FULL_STATUS_ORDER[Math.max(...indexes)] ?? null,
      lowestStep: FULL_STATUS_ORDER[Math.min(...indexes)] ?? null,
    };
  }, [selectedPositions, getDoorStatus]);
  const isMixedStep = selectedStep !== null && selectedStep !== lowestStep;

  // Lệnh đang bôi đỏ: bỏ lệnh đã hủy (không còn trong ma trận) và lệnh đã chọn đủ cửa
  const conflictOrderIds = useMemo(() => {
    if (conflictIds.length === 0) return new Set<number>();
    const existing = new Set(
      matrixItems.map((m) => m.productionOrderId).filter((id): id is number => id != null),
    );
    const covered = listFullyCoveredOrderIds(selectedIds, matrixItems);
    return new Set(conflictIds.filter((id) => existing.has(id) && !covered.has(id)));
  }, [conflictIds, matrixItems, selectedIds]);

  /** Đặt lại vùng chọn, giữ trạng thái xung đột nhưng bỏ lệnh đã chọn đủ. */
  const select = (next: number[]) => {
    setSelectedIds(next);
    if (next.length === 0) {
      setConflictIds([]);
      return;
    }
    const covered = listFullyCoveredOrderIds(next, matrixItems);
    setConflictIds((prev) => prev.filter((id) => !covered.has(id)));
  };

  /** Chọn mới hoàn toàn (đổi mốc): thoát chế độ xung đột. */
  const replace = (next: number[]) => {
    setSelectedIds(next);
    setConflictIds([]);
  };

  const clear = () => replace([]);

  const toggleSelect = (id: number) => {
    const door = positions.find((p) => p.id === id);
    if (!door) return;
    if (selectedIds.includes(id)) {
      select(selectedIds.filter((item) => item !== id));
      return;
    }
    const orderId = matrixItemMap.get(id)?.productionOrderId;
    const isConflictDoor = orderId != null && conflictOrderIds.has(orderId);
    if (isConflictDoor || !selectedStep || selectedStep === stepOf(door)) {
      select([...selectedIds, id]);
    } else {
      replace([id]);
    }
  };

  /**
   * Kiểm tra trước khi mở hộp thoại lùi mốc (đích mặc định = mốc ngay trước mốc thấp nhất đang chọn).
   * Trả false nếu còn lệnh chọn thiếu cửa: bôi đỏ cửa cùng lệnh và báo bằng toast.
   */
  const checkRevertAllowed = (): boolean => {
    if (!lowestStep) return false;
    const defaultTarget = FULL_STATUS_ORDER[FULL_STATUS_ORDER.indexOf(lowestStep) - 1] ?? '';
    const blocking = resolveBlockingOrders(selectedPositions, matrixItems, defaultTarget);
    if (blocking.length === 0) {
      setConflictIds([]);
      return true;
    }
    setConflictIds(blocking.map((g) => g.orderId));
    const detail = blocking
      .map(
        (g) =>
          `Cửa ${g.selectedCodes.join(', ')} thuộc lệnh ${g.orderCode} gồm ${g.doors.map((d) => d.positionCode).join(', ')}.`,
      )
      .join(' ');
    toast.error(`${detail} Phải lùi cả lệnh: hãy chọn thêm các cửa đang bôi đỏ.`, { duration: 7000 });
    return false;
  };

  return {
    selectedIds,
    selectedPositions,
    selectedStep,
    lowestStep,
    isMixedStep,
    conflictOrderIds,
    toggleSelect,
    select,
    replace,
    clear,
    checkRevertAllowed,
  };
}
