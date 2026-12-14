'use client';

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, Send, ShieldCheck, Undo2 } from 'lucide-react';
import {
  approveQuotation,
  returnQuotation,
  submitAndApproveQuotation,
  submitQuotation,
} from '@/actions';
import { Badge, Button } from '@/components';
import { QUOTATION_STATUS_MAP } from '@/config';
import { useCan } from '@/hooks';
import { canApproveFromDraft, QUOTATION_CHANGED_MESSAGE, showErrorToast } from '@/utils';
import type { ProjectQuotationDetail } from '@/types';
import { highlightKey } from '@/utils/highlight-row';
import { invalidateQuotationQueries } from '../../hooks/use-active-quotation';
import { ReasonModal } from './quotation-approval-modals';

interface QuotationApprovalBarProps {
  projectId: number;
  quotation: ProjectQuotationDetail;
}

const STEP_HINT: Record<string, string> = {
  draft: 'Báo giá đang nháp. Trình admin duyệt.',
  pending_approval: 'Đang chờ admin duyệt giá, chiết khấu và biên lợi nhuận.',
  approved: 'Đã duyệt. In báo giá cho khách ký rồi lập hợp đồng',
  // Trạng thái cũ (trước khi bỏ bước gửi/ký khách), giữ để hiển thị dữ liệu cũ
  sent: 'Báo giá cũ đã gửi khách. Có thể lập hợp đồng ở tab Hợp đồng.',
  accepted: 'Khách đã đồng ý báo giá. Sang tab Hợp đồng để lập hợp đồng.',
  rejected: 'Khách từ chối. Sửa cấu hình giá rồi bấm lưu để tạo phiên bản mới.',
  superseded: 'Báo giá đã được thay bằng phiên bản mới.',
  not_chosen: 'Khách không chọn phương án này.',
};

/** Vòng duyệt báo giá: sale trình -> admin duyệt. In báo giá cho khách ký ngoài hệ thống. */
export function QuotationApprovalBar({ projectId, quotation }: QuotationApprovalBarProps) {
  const can = quotation._can ?? {};
  const { can: hasPermission } = useCan();
  const isDraftApprovable = canApproveFromDraft(quotation, hasPermission('quotation:approve'));
  const [isReturning, setIsReturning] = useState(false);
  const status = QUOTATION_STATUS_MAP[quotation.status] ?? { label: quotation.status, variant: 'default' };

  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onError: (err) => showErrorToast(err, 'Không thực hiện được thao tác báo giá'),
    // Làm mới cả khi lỗi: duyệt từ nháp có thể đã trình xong rồi mới lỗi
    onSettled: () => invalidateQuotationQueries(projectId),
  });
  const act = (action: () => Promise<unknown>, message: string) =>
    run.mutate(action, { onSuccess: () => toast.success(message) });

  const approveDraft = () =>
    run.mutate(() => submitAndApproveQuotation(quotation, projectId), {
      onSuccess: (res) => {
        const result = res as Awaited<ReturnType<typeof submitAndApproveQuotation>>;
        if (result.isApproved) toast.success('Đã duyệt báo giá');
        else toast(QUOTATION_CHANGED_MESSAGE, { duration: 6000 });
      },
    });

  const isBlocked = quotation.isOutdated;

  return (
    <div
      data-highlight-id={highlightKey('quotation', quotation.id)}
      className="flex flex-col gap-3 rounded-control border border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex items-start gap-2 text-xs text-slate-600">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" />
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-800">
              {quotation.code} (v{quotation.version})
            </span>
            <Badge variant={status.variant} size="sm">
              {status.label}
            </Badge>
          </div>
          <p>
            {isDraftApprovable
              ? 'Báo giá đang nháp. Bạn có quyền duyệt, bấm Duyệt báo giá để duyệt ngay.'
              : STEP_HINT[quotation.status]}
          </p>
          {quotation.reviewNote && (
            <p className="text-amber-700">Admin ghi chú: {quotation.reviewNote}</p>
          )}
          {quotation.customerNote && <p className="text-slate-500">Khách: {quotation.customerNote}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {isDraftApprovable && (
          <Button
            size="sm"
            leftIcon={<CheckCircle2 size={14} />}
            disabled={isBlocked || run.isPending}
            onClick={approveDraft}
          >
            Duyệt báo giá
          </Button>
        )}
        {quotation.status === 'draft' && can.submit && !isDraftApprovable && (
          <Button
            size="sm"
            leftIcon={<Send size={14} />}
            disabled={isBlocked || run.isPending}
            onClick={() => act(() => submitQuotation(projectId, quotation.id), 'Đã trình admin duyệt')}
          >
            Trình duyệt
          </Button>
        )}
        {quotation.status === 'pending_approval' && (can.approve || can.reject) && (
          <>
            {can.reject && (
              <Button size="sm" variant="outline" leftIcon={<Undo2 size={14} />} onClick={() => setIsReturning(true)}>
                Trả lại
              </Button>
            )}
            {can.approve && (
            <Button
              size="sm"
              leftIcon={<CheckCircle2 size={14} />}
              disabled={isBlocked || run.isPending}
              onClick={() => act(() => approveQuotation(projectId, quotation.id), 'Đã duyệt báo giá')}
            >
              Duyệt báo giá
            </Button>
            )}
          </>
        )}
        {quotation.status === 'approved' && can.reject && (
          <Button size="sm" variant="ghost" leftIcon={<Undo2 size={14} />} onClick={() => setIsReturning(true)}>
            Thu hồi duyệt
          </Button>
        )}
      </div>

      <ReasonModal
        isOpen={isReturning}
        isSubmitting={run.isPending}
        onClose={() => setIsReturning(false)}
        onConfirm={(reason) =>
          run.mutate(() => returnQuotation(projectId, quotation.id, reason), {
            onSuccess: () => {
              toast.success('Đã trả lại cho sale sửa');
              setIsReturning(false);
            },
          })
        }
      />
    </div>
  );
}
