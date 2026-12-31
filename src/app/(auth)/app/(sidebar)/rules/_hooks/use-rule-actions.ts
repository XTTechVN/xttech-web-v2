'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  acknowledgeDocument,
  deleteDocument,
  publishDocument,
  reviewDocument,
  submitDocument,
  suspendDocument,
} from '@/actions/document';
import type { PublishDocumentPayload } from '@/types';
import { invalidateDocumentQueries, RULES_QUERY_KEYS } from '@/utils';

interface UseRuleActionsOptions {
  onDone?: () => void;
}

export function useRuleActions({ onDone }: UseRuleActionsOptions = {}) {
  const queryClient = useQueryClient();

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEYS.root });
    invalidateDocumentQueries(queryClient);
    // Trang chi tiết tài liệu dùng key riêng ['document', id]
    queryClient.invalidateQueries({ queryKey: ['document'] });
    onDone?.();
  };

  const onError = (error: Error) => {
    toast.error(error.message);
  };

  const submitMutation = useMutation({
    mutationFn: ({ id, approverId }: { id: number; approverId: string }) => submitDocument(id, { approverId }),
    onSuccess: () => {
      toast.success('Đã gửi văn bản đi phê duyệt');
      refreshAll();
    },
    onError,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, isApproved, note }: { id: number; isApproved: boolean; note?: string }) =>
      reviewDocument(id, { approvalStatus: isApproved ? 'approved' : 'rejected', approvalNote: note }),
    onSuccess: (_, variables) => {
      toast.success(variables.isApproved ? 'Đã phê duyệt văn bản' : 'Đã từ chối, văn bản được trả về bản nháp');
      refreshAll();
    },
    onError,
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PublishDocumentPayload }) => publishDocument(id, payload),
    onSuccess: (_, { payload }) => {
      toast.success(payload.requireReread === undefined ? 'Đã ban hành văn bản' : 'Đã ban hành lại văn bản');
      refreshAll();
    },
    onError,
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => suspendDocument(id, { reason }),
    onSuccess: () => {
      toast.success('Đã tạm ngừng ban hành văn bản');
      refreshAll();
    },
    onError,
  });

  const acknowledgeMutation = useMutation({
    mutationFn: (id: number) => acknowledgeDocument(id),
    onSuccess: () => {
      toast.success('Đã xác nhận đã đọc và hiểu');
      refreshAll();
    },
    onError,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDocument(id),
    onSuccess: () => {
      toast.success('Đã xóa bản nháp');
      refreshAll();
    },
    onError,
  });

  return {
    submitMutation,
    reviewMutation,
    publishMutation,
    suspendMutation,
    acknowledgeMutation,
    deleteMutation,
    refreshAll,
  };
}
