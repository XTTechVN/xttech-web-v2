// Thẻ xác nhận trong câu trả lời APEX ở Tin nhắn: chỉ người gọi dùng (id lượt lấy từ `ChatApexView.turn`, không từ gói mã hóa).
// Lỗi confirm, cancel không trả DraftView nên phải tải lại lượt để biết trạng thái thật.
import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelAssistantDraft, confirmAssistantDraft, getAssistantConversation } from '@/actions/assistant';
import { assistantErrorMessage, invalidateAssistantWorkData } from '@/utils/assistant';
import { APEX_DRAFTS_KEY } from '@/utils/chat-apex';
import type { AssistantConversationDetail, AssistantDraft, ChatApexTurn } from '@/types';
import type { AssistantDraftAction, AssistantDraftActionState } from './use-assistant-drafts';

const draftsOf = (detail: AssistantConversationDetail, turn: ChatApexTurn): AssistantDraft[] =>
  detail.messages.find((m) => m.id === turn.messageId)?.drafts ?? [];

/**
 * `live`: thẻ đến từ luồng đang chạy (chưa đăng), dùng thay dữ liệu tải từ máy chủ.
 * Thẻ vừa thao tác (hoặc vừa tải lại) được giữ đè lên danh sách gốc để hiện ngay trạng thái mới.
 */
export function useApexDrafts(turn: ChatApexTurn | null, live?: AssistantDraft[]) {
  const queryClient = useQueryClient();
  const [latest, setLatest] = useState<Record<string, AssistantDraft>>({});
  const [draftActions, setDraftActions] = useState<Record<string, AssistantDraftActionState>>({});
  const queryKey = [APEX_DRAFTS_KEY, turn?.conversationId, turn?.messageId] as const;

  const query = useQuery({
    queryKey,
    queryFn: () => getAssistantConversation(turn!.conversationId),
    enabled: !!turn && !live,
    select: (detail) => draftsOf(detail, turn!),
  });

  const base = live ?? query.data ?? [];
  const drafts = base.map((d) => latest[d.id] ?? d);

  const keep = useCallback((list: AssistantDraft[]) => setLatest((all) => ({ ...all, ...Object.fromEntries(list.map((d) => [d.id, d])) })), []);

  const refresh = useCallback(async (): Promise<AssistantDraft[]> => {
    if (!turn) return [];
    const detail = await queryClient.fetchQuery({ queryKey, queryFn: () => getAssistantConversation(turn.conversationId), staleTime: 0 });
    const list = draftsOf(detail, turn);
    keep(list);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- queryKey dựng lại từ đúng hai id của turn
  }, [queryClient, turn?.conversationId, turn?.messageId, keep]);

  const runDraftAction = useCallback(
    async (draftId: string, action: AssistantDraftAction) => {
      setDraftActions((all) => ({ ...all, [draftId]: { pending: action, error: '' } }));
      let error = '';
      try {
        if (action === 'refresh') {
          await refresh();
        } else {
          const view = await (action === 'confirm' ? confirmAssistantDraft : cancelAssistantDraft)(draftId);
          keep([view]);
          if (view.status === 'confirmed') invalidateAssistantWorkData();
        }
      } catch (err) {
        const message = assistantErrorMessage(err, 'Không thực hiện được, hãy thử lại.');
        const list = await refresh().catch(() => []);
        const confirmed = list.find((d) => d.id === draftId)?.status === 'confirmed';
        if (confirmed) invalidateAssistantWorkData();
        error = confirmed ? '' : message;
      }
      setDraftActions((all) => ({ ...all, [draftId]: { pending: null, error } }));
    },
    [refresh, keep],
  );

  return { drafts, draftActions, runDraftAction, loading: !live && query.isLoading, failed: !live && query.isError };
}
