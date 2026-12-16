'use client';

import React, { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { revertDoorProgress } from '@/actions';
import { Button, Modal, Select, Textarea } from '@/components';
import { useCan } from '@/hooks';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import type { ProgressMatrixItem, ProgressStepCode, ProjectDoorPosition } from '@/types';
import {
  FULL_STATUS_ORDER,
  PROGRESS_STEP_LABEL,
  resolveBlockingOrders,
  resolveFullyCoveredOrders,
} from '../utils';

interface RevertProgressModalProps {
  projectId: number;
  isOpen: boolean;
  onClose: () => void;
  selectedPositions: ProjectDoorPosition[];
  /** Mốc tiến xa nhất trong các cửa đang chọn. */
  currentStep?: ProgressStepCode;
  /** Mốc thấp nhất trong các cửa đang chọn (mốc đích chỉ được thấp hơn mốc này); mặc định = currentStep. */
  lowestStep?: ProgressStepCode;
  /** Ma trận tiến độ cả dự án: để biết các cửa cùng lệnh sản xuất. */
  matrixItems: ProgressMatrixItem[];
  /** Yêu cầu cha mở hộp thoại hủy cả lệnh. */
  onRequestCancelOrder: (orderId: number) => void;
  onSuccess: () => void;
}

/** Admin lùi mốc tiến độ của các cửa đã chọn — bắt buộc nhập lý do, được lưu vào nhật ký tiến độ. */
export function RevertProgressModal(props: RevertProgressModalProps) {
  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} title="Lùi trạng thái tiến độ" className="max-w-md w-full">
      {props.isOpen && props.currentStep && <RevertForm {...props} currentStep={props.currentStep} />}
    </Modal>
  );
}

function RevertForm({
  projectId,
  onClose,
  selectedPositions,
  currentStep,
  lowestStep = currentStep,
  matrixItems,
  onRequestCancelOrder,
  onSuccess,
}: RevertProgressModalProps & { currentStep: ProgressStepCode }) {
  const { can } = useCan();
  const earlierSteps = FULL_STATUS_ORDER.slice(0, FULL_STATUS_ORDER.indexOf(lowestStep));
  const [targetStep, setTargetStep] = useState<string>(earlierSteps[earlierSteps.length - 1] ?? '');
  const [reason, setReason] = useState('');
  const blockingOrders = useMemo(
    () => resolveBlockingOrders(selectedPositions, matrixItems, targetStep as ProgressStepCode | ''),
    [selectedPositions, matrixItems, targetStep],
  );
  // Lệnh đã chọn đủ cửa: lùi xuống dưới "Xong xưởng" thì backend tự hủy lệnh
  const autoCancelOrders = useMemo(
    () => resolveFullyCoveredOrders(selectedPositions, matrixItems, targetStep as ProgressStepCode | ''),
    [selectedPositions, matrixItems, targetStep],
  );
  const isBlocked = blockingOrders.length > 0;

  const revert = useMutation({
    mutationFn: () =>
      revertDoorProgress(projectId, {
        positionIds: selectedPositions.map((p) => p.id),
        targetStep: targetStep as ProgressStepCode,
        reason: reason.trim(),
      }),
    onSuccess: () => {
      ['progress_matrix', 'production_orders', 'project_positions', 'project', 'project_overview'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key, projectId] }),
      );
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['warehouse'] });
      const cancelledText =
        autoCancelOrders.length > 0 ? ` và hủy lệnh ${autoCancelOrders.map((g) => g.orderCode).join(', ')}` : '';
      toast.success(
        `Đã lùi ${selectedPositions.length} cửa về "${PROGRESS_STEP_LABEL[targetStep as ProgressStepCode]}"${cancelledText}`,
      );
      onSuccess();
      onClose();
    },
    onError: (error) => showErrorToast(error, 'Không lùi được trạng thái'),
  });

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-control border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
        <AlertTriangle size={14} className="mt-px shrink-0" />
        Lùi {selectedPositions.length} cửa từ &quot;{PROGRESS_STEP_LABEL[currentStep]}&quot;. Thao tác được ghi vào nhật
        ký tiến độ kèm lý do.
      </div>
      <Select
        label="Lùi về mốc"
        value={targetStep}
        onChange={(e) => setTargetStep(e.target.value)}
        options={earlierSteps.map((step) => ({ value: step, label: PROGRESS_STEP_LABEL[step] }))}
        fullWidth
      />
      {autoCancelOrders.map((group) => (
        <div
          key={group.orderId}
          className="flex items-start gap-2 rounded-control border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
        >
          <AlertTriangle size={14} className="mt-px shrink-0" />
          <p>
            Lệnh <b>{group.orderCode}</b> sẽ bị hủy tự động; các cửa{' '}
            {group.doors.map((d) => d.positionCode).join(', ')} về &quot;{PROGRESS_STEP_LABEL.surveyed}&quot;.
          </p>
        </div>
      ))}
      {blockingOrders.map((group) => (
        <div
          key={group.orderId}
          className="space-y-2 rounded-control border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
        >
          <p className="font-semibold">
            Cửa {group.selectedCodes.join(', ')} thuộc lệnh {group.orderCode} gồm{' '}
            {group.doors.map((d) => d.positionCode).join(', ')}. Phải hủy cả lệnh để lùi.
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {group.doors.map((d) => (
              <li
                key={d.positionId}
                className="rounded border border-red-200 bg-white px-1.5 py-0.5 font-medium tabular-nums"
              >
                {d.positionCode}
              </li>
            ))}
          </ul>
          {can('production_order:cancel') ? (
            <Button size="sm" variant="danger" onClick={() => onRequestCancelOrder(group.orderId)}>
              Hủy lệnh và lùi tất cả
            </Button>
          ) : (
            <p className="text-red-700">Bạn không có quyền hủy lệnh sản xuất. Hãy nhờ người có quyền xử lý.</p>
          )}
        </div>
      ))}
      {!isBlocked && (
        <Textarea
          label="Lý do (bắt buộc)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          fullWidth
        />
      )}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Button variant="outline" size="sm" onClick={onClose}>
          Đóng
        </Button>
        {!isBlocked && (
          <Button
            size="sm"
            variant="danger"
            disabled={!targetStep || reason.trim().length < 5}
            loading={revert.isPending}
            onClick={() => revert.mutate()}
          >
            Xác nhận lùi mốc
          </Button>
        )}
      </div>
    </div>
  );
}
