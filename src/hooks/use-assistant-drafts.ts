// Xác nhận / hủy / làm mới bản nháp. Lỗi confirm, cancel không trả DraftView nên phải tải lại hội thoại.
import { useCallback, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { cancelAssistantDraft, confirmAssistantDraft, getAssistantConversation } from '@/actions/assistant';
import { assistantErrorMessage, mergeDrafts } from '@/utils/assistant';
import { invalidateAdjustmentData } from '@/utils/attendance';
import type { AssistantChatEntry, AssistantDraft } from '@/types';

export type AssistantDraftAction = 'confirm' | 'cancel' | 'refresh';

export interface AssistantDraftActionState {
  pending: AssistantDraftAction | null;
  error: string;
}

const WORK_QUERY_KEYS = ['leave-requests', 'leave-requests-stats', 'staff-tasks', 'staff-tasks-summary', 'staff-tasks-report'];

export function useAssistantDrafts(
  conversationRef: RefObject<string | null>,
  setEntries: Dispatch<SetStateAction<AssistantChatEntry[]>>,
) {
  const queryClient = useQueryClient();
  const [draftActions, setDraftActions] = useState<Record<string, AssistantDraftActionState>>({});

  const setAction = useCallback((id: string, state: AssistantDraftActionState) => setDraftActions((all) => ({ ...all, [id]: state })), []);

  const applyDrafts = useCallback(
    (drafts: AssistantDraft[]) => setEntries((entries) => mergeDrafts(entries, drafts)),
    [setEntries],
  );

  const refreshDrafts = useCallback(async (): Promise<AssistantDraft[]> => {
    const id = conversationRef.current;
    if (!id) return [];
    const detail = await getAssistantConversation(id);
    const drafts = detail.messages.flatMap((m) => m.drafts);
    applyDrafts(drafts);
    return drafts;
  }, [conversationRef, applyDrafts]);

  const refreshWorkData = useCallback(() => {
    WORK_QUERY_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    invalidateAdjustmentData(); // khiếu nại và chấm công
  }, [queryClient]);

  const runDraftAction = useCallback(
    async (draftId: string, action: AssistantDraftAction) => {
      setAction(draftId, { pending: action, error: '' });
      try {
        if (action === 'refresh') {
          await refreshDrafts();
        } else {
          const view = await (action === 'confirm' ? confirmAssistantDraft : cancelAssistantDraft)(draftId);
          applyDrafts([view]);
          if (view.status === 'confirmed') refreshWorkData();
        }
        setAction(draftId, { pending: null, error: '' });
      } catch (error) {
        const message = assistantErrorMessage(error, 'Không thực hiện được, hãy thử lại.');
        // Server không trả thẻ khi lỗi: tải lại để lấy trạng thái thật
        const drafts = await refreshDrafts().catch(() => []);
        const confirmed = drafts.find((d) => d.id === draftId)?.status === 'confirmed';
        if (confirmed) refreshWorkData();
        setAction(draftId, { pending: null, error: confirmed ? '' : message });
      }
    },
    [setAction, refreshDrafts, applyDrafts, refreshWorkData],
  );

  return { draftActions, runDraftAction, refreshDrafts };
}
