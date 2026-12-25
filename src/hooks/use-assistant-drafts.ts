// Xác nhận / hủy / làm mới bản nháp. Lỗi confirm, cancel không trả DraftView nên phải tải lại hội thoại.
import { useCallback, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { cancelAssistantDraft, confirmAssistantDraft, getAssistantConversation } from '@/actions/assistant';
import { assistantErrorMessage, invalidateAssistantWorkData, mergeDrafts } from '@/utils/assistant';
import type { AssistantChatEntry, AssistantDraft } from '@/types';

export type AssistantDraftAction = 'confirm' | 'cancel' | 'refresh';

export interface AssistantDraftActionState {
  pending: AssistantDraftAction | null;
  error: string;
}

export function useAssistantDrafts(
  conversationRef: RefObject<string | null>,
  setEntries: Dispatch<SetStateAction<AssistantChatEntry[]>>,
  onConfirmed?: (draft: AssistantDraft) => void,
) {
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

  const runDraftAction = useCallback(
    async (draftId: string, action: AssistantDraftAction) => {
      setAction(draftId, { pending: action, error: '' });
      try {
        let done: AssistantDraft | undefined;
        if (action === 'refresh') {
          done = (await refreshDrafts()).find((d) => d.id === draftId);
        } else {
          done = await (action === 'confirm' ? confirmAssistantDraft : cancelAssistantDraft)(draftId);
          applyDrafts([done]);
          if (done.status === 'confirmed') invalidateAssistantWorkData();
        }
        setAction(draftId, { pending: null, error: '' });
        if (done?.status === 'confirmed') onConfirmed?.(done);
      } catch (error) {
        const message = assistantErrorMessage(error, 'Không thực hiện được, hãy thử lại.');
        // Server không trả thẻ khi lỗi: tải lại để lấy trạng thái thật
        const drafts = await refreshDrafts().catch(() => []);
        const found = drafts.find((d) => d.id === draftId);
        const confirmed = found?.status === 'confirmed';
        if (confirmed) invalidateAssistantWorkData();
        setAction(draftId, { pending: null, error: confirmed ? '' : message });
        if (found && confirmed) onConfirmed?.(found);
      }
    },
    [setAction, refreshDrafts, applyDrafts, onConfirmed],
  );

  return { draftActions, runDraftAction, refreshDrafts };
}
