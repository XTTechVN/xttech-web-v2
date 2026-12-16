'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCancelOrderPreview } from '@/actions';
import { Button, Modal } from '@/components';
import { useCan } from '@/hooks';
import { getErrorMessage } from '@/utils';
import { CancelOrderPreviewBody } from '../components/cancel-order-preview-body';

export interface CancelOrderTarget {
  id: number;
  code: string;
  name?: string | null;
}

export interface CancelProductionOrderModalProps {
  projectId: number;
  order: CancelOrderTarget | null;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: (orderId: number, note: string) => void;
}

const MIN_REASON_LENGTH = 5;

export function CancelProductionOrderModal(props: CancelProductionOrderModalProps) {
  return (
    <Modal
      isOpen={Boolean(props.order)}
      onClose={props.onClose}
      title="Xác nhận hủy lệnh sản xuất"
      className="m-2 max-w-lg w-full"
    >
      {props.order && <CancelForm key={props.order.id} {...props} order={props.order} />}
    </Modal>
  );
}

function CancelForm({
  projectId,
  order,
  isPending = false,
  onClose,
  onConfirm,
}: CancelProductionOrderModalProps & { order: CancelOrderTarget }) {
  const { can } = useCan();
  const [note, setNote] = useState('');
  const canRead = can('production_order:read');

  const { data: preview, isLoading, error } = useQuery({
    queryKey: ['cancel_order_preview', projectId, order.id],
    queryFn: () => getCancelOrderPreview(projectId, order.id),
    enabled: canRead,
    refetchOnMount: 'always',
    gcTime: 0,
  });

  // Hủy lệnh đã có cửa xong xưởng cần thêm quyền lùi tiến độ
  const missingRevertPermission = Boolean(preview?.hasFinishedDoors) && !can('door_progress:revert');
  const needsReason = Boolean(preview?.hasFinishedDoors);
  const isReasonValid = !needsReason || note.trim().length >= MIN_REASON_LENGTH;
  const canSubmit = canRead
    ? Boolean(preview?.canCancel) && !missingRevertPermission && isReasonValid
    : true;

  return (
    <>
      <div className="space-y-3 py-1">
        <p className="text-sm leading-relaxed text-slate-600">
          Hủy lệnh sản xuất <strong className="font-semibold text-slate-900">{order.code}</strong>
          {order.name ? ` (${order.name})` : ''}. Mọi cửa trong lệnh sẽ quay về trạng thái chờ sản xuất.
        </p>

        {!canRead ? (
          <p className="rounded-control border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-500">
            Bạn không có quyền xem trước nội dung hủy lệnh. Hệ thống vẫn kiểm tra điều kiện khi xác nhận.
          </p>
        ) : isLoading ? (
          <p className="py-6 text-center text-xs text-slate-400">Đang tải nội dung hủy lệnh...</p>
        ) : error || !preview ? (
          <p className="rounded-control border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {getErrorMessage(error, 'Không tải được nội dung hủy lệnh')}
          </p>
        ) : (
          <CancelOrderPreviewBody preview={preview} />
        )}

        {missingRevertPermission && (
          <p className="rounded-control border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            Lệnh đã có cửa xong xưởng: cần đồng thời quyền hủy lệnh và quyền lùi tiến độ cửa. Hãy nhờ quản trị viên
            thực hiện.
          </p>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Lý do hủy lệnh{needsReason ? ' (bắt buộc, tối thiểu 5 ký tự)' : ' (ghi chú)'}
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập lý do hủy lệnh sản xuất (VD: Thay đổi thiết kế, gộp đợt thi công...)"
            className="w-full resize-none rounded-control border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div className="mt-5 flex w-full justify-end gap-3 border-t border-slate-100 pt-3">
        <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
          Đóng
        </Button>
        <Button
          variant="danger"
          size="sm"
          loading={isPending}
          disabled={!canSubmit}
          onClick={() => onConfirm(order.id, note.trim())}
        >
          Xác nhận hủy lệnh
        </Button>
      </div>
    </>
  );
}
