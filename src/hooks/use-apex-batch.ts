// Hoàn tác hoặc đánh dấu đã kiểm loạt cửa APEX tạo, hoàn tác lần APEX sửa cửa (thẻ trong chat và dải thông báo ở dự án)
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { reviewApexBatch, undoApexBatch, undoApexEdit } from '@/actions/project';
import type { ApexBatchUndoResult, ApexEditUndoResult } from '@/types';
import { assistantErrorMessage } from '@/utils/assistant';
import { invalidateProjectDoorData } from '@/utils/project-doors';

/** `onDone` chạy cả khi nút đã biến mất khỏi màn hình (khác với callback truyền vào `mutate`) */
export function useUndoApexBatch(projectId: number, onDone: (batchId: string, result: ApexBatchUndoResult) => void) {
  return useMutation({
    mutationFn: (batchId: string) => undoApexBatch(projectId, batchId),
    onSuccess: (result, batchId) => {
      onDone(batchId, result);
      toast.success(`Đã xóa ${result.deletedCodes.length} cửa APEX tạo`);
    },
    onError: (error) => toast.error(assistantErrorMessage(error, 'Không hoàn tác được loạt cửa.')),
    onSettled: () => invalidateProjectDoorData(projectId),
  });
}

export function useUndoApexEdit(projectId: number, onDone: (editId: string, result: ApexEditUndoResult) => void) {
  return useMutation({
    mutationFn: (editId: string) => undoApexEdit(projectId, editId),
    onSuccess: (result, editId) => {
      onDone(editId, result);
      const skipped = result.skipped?.length ?? 0;
      if (!result.restoredCount) toast.error('Không hoàn tác được cửa nào');
      else toast.success(`Đã hoàn tác ${result.restoredCount} cửa${skipped ? `, giữ nguyên ${skipped} cửa` : ''}`);
    },
    onError: (error) => toast.error(assistantErrorMessage(error, 'Không hoàn tác được lần sửa cửa.')),
    onSettled: () => invalidateProjectDoorData(projectId),
  });
}

export function useReviewApexBatch(projectId: number) {
  return useMutation({
    mutationFn: (batchId: string) => reviewApexBatch(projectId, batchId),
    onSuccess: (result) => void toast.success(`Đã đánh dấu kiểm ${result.updatedCount} cửa`),
    onError: (error) => toast.error(assistantErrorMessage(error, 'Không đánh dấu đã kiểm được.')),
    onSettled: () => invalidateProjectDoorData(projectId),
  });
}
