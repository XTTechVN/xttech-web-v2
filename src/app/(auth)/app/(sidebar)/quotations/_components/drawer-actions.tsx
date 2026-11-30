'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  approveQuotation,
  QuotationApproveAfterSubmitError,
  returnQuotation,
  submitAndApproveQuotation,
} from '@/actions';
import { Input } from '@/components';
import { Button } from '@/components-remake';
import type { QuotationOverviewItem } from '@/types';
import { canApproveFromDraft, invalidateQuotationQueries, QUOTATION_CHANGED_MESSAGE, showErrorToast } from '@/utils';

interface Props {
  quotation: QuotationOverviewItem;
  canApprove: boolean;
  onClose: () => void;
}

interface ActionResult {
  isDone: boolean;
  message: string;
}

// Nút duyệt / trả lại / thu hồi duyệt trong chân drawer; cha gắn key theo id + trạng thái để reset ô lý do
export function DrawerActions({ quotation: q, canApprove, onClose }: Props) {
  // null: chưa mở ô nhập lý do
  const [reason, setReason] = useState<string | null>(null);

  const run = useMutation({
    mutationFn: (task: () => Promise<ActionResult>) => task(),
    onSuccess: ({ isDone, message }) => {
      if (isDone) toast.success(message);
      else toast(message, { duration: 6000 });
      onClose();
    },
    onError: (err) => {
      showErrorToast(err, 'Không thực hiện được thao tác báo giá');
      if (err instanceof QuotationApproveAfterSubmitError) onClose();
    },
    onSettled: () => invalidateQuotationQueries(q.projectId),
  });

  const isDraftApprovable = canApproveFromDraft(q, canApprove);
  const showApprove = isDraftApprovable || (q.status === 'pending_approval' && !!q._can?.approve);
  const showReturn = (q.status === 'pending_approval' || q.status === 'approved') && !!q._can?.reject;
  const returnLabel = q.status === 'approved' ? 'Thu hồi duyệt' : 'Trả lại';

  const approve = () =>
    run.mutate(async () => {
      if (!isDraftApprovable) {
        const res = await approveQuotation(q.projectId, q.id);
        return { isDone: true, message: `Đã duyệt báo giá ${res.code}` };
      }
      const { isApproved, quotation } = await submitAndApproveQuotation(q, q.projectId);
      return isApproved
        ? { isDone: true, message: `Đã duyệt báo giá ${quotation.code}` }
        : { isDone: false, message: QUOTATION_CHANGED_MESSAGE };
    });

  const sendBack = (text: string) =>
    run.mutate(async () => {
      const res = await returnQuotation(q.projectId, q.id, text);
      const done = q.status === 'approved' ? 'Đã thu hồi duyệt báo giá' : 'Đã trả lại báo giá';
      return { isDone: true, message: `${done} ${res.code}` };
    });

  if (reason !== null) {
    const text = reason.trim();
    return (
      <form
        className="flex w-full flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.length >= 3 && !run.isPending) sendBack(text);
        }}
      >
        <Input
          label={`Lý do ${returnLabel.toLowerCase()} (bắt buộc)`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-11 md:h-10"
          autoFocus
          fullWidth
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={run.isPending} onClick={() => setReason(null)}>
            Hủy
          </Button>
          <Button type="submit" className="flex-1 md:flex-none" disabled={text.length < 3} loading={run.isPending}>
            Xác nhận
          </Button>
        </div>
      </form>
    );
  }

  return (
    <>
      {showReturn && (
        <Button
          variant="outline"
          className="flex-1 md:flex-none"
          icon={<Undo2 size={16} />}
          disabled={run.isPending}
          onClick={() => setReason('')}
        >
          {returnLabel}
        </Button>
      )}
      {showApprove && (
        <Button className="flex-1 md:flex-none" icon={<CheckCircle2 size={16} />} loading={run.isPending} onClick={approve}>
          Duyệt
        </Button>
      )}
    </>
  );
}
