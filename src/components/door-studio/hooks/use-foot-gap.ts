import { useMemo } from 'react';
import toast from 'react-hot-toast';
import type { FrameShape, SceneCellNode } from '../studio-types';
import { findNode, isFootGapCell } from '../utils/door-tree-utils';
import {
  addFootGap,
  canAddFootGap,
  canConvertToFootGap,
  collectFootGapCells,
  convertToFootGap,
  FootGapEdit,
  FootGapLimits,
  getFootGapLimits,
  normalizeFootGaps,
  removeFootGap,
  restoreFootGapGlass,
} from '../utils/foot-gap-utils';

/** Trạng thái và thao tác hở chân cho ô đang chọn, dùng ở panel thuộc tính ô */
export interface FootGapController {
  canAdd: boolean;
  canConvert: boolean;
  limits: FootGapLimits | null;
  onAdd: () => void;
  onConvert: () => void;
  onRestoreGlass: () => void;
  onRemove: () => void;
}

interface UseFootGapParams {
  /** Cây ô đã khớp kích thước phủ bì hiện tại */
  baseRoot: SceneCellNode;
  selectedCellId: string | null;
  frameShape: FrameShape;
  onChangeFrameShape: (shape: FrameShape) => void;
  onCommit: (root: SceneCellNode) => void;
  onSelectCell: (cellId: string) => void;
}

const BLOCKED_CELL_MESSAGE =
  'Ô này đang để trống (hở chân). Bấm "Lắp kính lại" hoặc "Bỏ đố hở chân" trước khi chia ô hay đổi kiểu mở.';

export function useFootGap({
  baseRoot,
  selectedCellId,
  frameShape,
  onChangeFrameShape,
  onCommit,
  onSelectCell,
}: UseFootGapParams) {
  const availability = useMemo(
    () => ({
      canAdd: selectedCellId ? canAddFootGap(baseRoot, selectedCellId, frameShape) : false,
      canConvert: selectedCellId ? canConvertToFootGap(baseRoot, selectedCellId, frameShape) : false,
      limits: getFootGapLimits(baseRoot),
    }),
    [baseRoot, selectedCellId, frameShape]
  );

  /** Ghi một bước lịch sử; trả về giới hạn sau khi đồng bộ để báo cho người dùng */
  const commit = (edit: FootGapEdit): FootGapLimits | null => {
    const next = normalizeFootGaps(baseRoot, edit.root, frameShape);
    onCommit(next);
    onSelectCell(edit.selectedCellId);
    return getFootGapLimits(next);
  };

  const handleAdd = () => {
    const edit = selectedCellId ? addFootGap(baseRoot, selectedCellId, frameShape) : null;
    if (!edit) return;
    const limits = commit(edit);
    toast.success(`Đã thêm đố hở chân cao ${limits?.heightMm} mm. Kéo đố hoặc gõ số để chỉnh.`);
  };

  const handleConvert = () => {
    const edit = selectedCellId ? convertToFootGap(baseRoot, selectedCellId, frameShape) : null;
    if (!edit) return;
    const limits = commit(edit);
    if (!limits) return;
    toast.success(
      limits.count > 1
        ? `Đã để trống ô. ${limits.count} ô hở chân cùng cao ${limits.heightMm} mm.`
        : `Đã để trống ô, hở chân cao ${limits.heightMm} mm.`
    );
  };

  const handleRestoreGlass = () => {
    const edit = selectedCellId ? restoreFootGapGlass(baseRoot, selectedCellId) : null;
    if (!edit) return;
    commit(edit);
    toast.success('Đã lắp kính lại, giữ nguyên đố');
  };

  const removeCell = (cellId: string) => {
    const edit = removeFootGap(baseRoot, cellId);
    if (!edit) return;
    commit(edit);
    toast.success('Đã bỏ đố hở chân');
  };

  /** true (kèm thông báo) khi thao tác nhắm vào một ô đang để trống */
  const blockOnCell = (cellId: string): boolean => {
    const node = findNode(baseRoot, cellId);
    if (!node || !isFootGapCell(node)) return false;
    toast.error(BLOCKED_CELL_MESSAGE);
    return true;
  };

  /** true (kèm thông báo) khi nhánh sắp đảo chiều đố còn ô để trống */
  const blockTranspose = (node: SceneCellNode): boolean => {
    if (collectFootGapCells(node).length === 0) return false;
    toast.error('Bỏ đố hở chân trước khi đảo chiều giao điểm đố');
    return true;
  };

  const selectFrameShape = (shape: FrameShape) => {
    if (shape !== 'rect' && collectFootGapCells(baseRoot).length > 0) {
      toast.error('Bỏ đố hở chân trước khi đổi hình khung');
      return;
    }
    onChangeFrameShape(shape);
  };

  const controller: FootGapController = {
    ...availability,
    onAdd: handleAdd,
    onConvert: handleConvert,
    onRestoreGlass: handleRestoreGlass,
    onRemove: () => {
      if (selectedCellId) removeCell(selectedCellId);
    },
  };

  return { controller, removeCell, blockOnCell, blockTranspose, selectFrameShape };
}
