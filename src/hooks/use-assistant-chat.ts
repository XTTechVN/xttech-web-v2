// Máy trạng thái của một cửa sổ trợ lý: gửi, nhận luồng, dừng, thử lại, mở cuộc trò chuyện cũ
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getAssistantConversation } from '@/actions/assistant';
import { AssistantRequestError, streamAssistantMessage } from '@/actions/assistant/stream';
import { ASSISTANT_ERROR_MAP } from '@/config/assistant';
import { useGuideStore } from '@/stores/useGuideStore';
import { applyStreamEvent, assistantErrorMessage, toChatEntry } from '@/utils/assistant';
import type { AssistantAttachment, AssistantChatEntry, AssistantFeedback, AssistantThinkingLevel } from '@/types';
import { useAssistantDrafts } from './use-assistant-drafts';
import { ASSISTANT_STATUS_KEY } from './use-assistant-status';

export const ASSISTANT_CONVERSATIONS_KEY = 'assistant-conversations';

interface Turn {
  content: string;
  clientMessageId: string;
  replyKey: string;
  attachments: AssistantAttachment[];
}

interface TurnOutcome {
  accepted: boolean;
  aborted: boolean;
  error: string;
}

const replyPlaceholder = ({ content, clientMessageId, replyKey, attachments }: Turn): AssistantChatEntry => ({
  key: replyKey,
  role: 'assistant',
  content: '',
  status: 'streaming',
  drafts: [],
  tables: [],
  tours: [],
  choices: [],
  retry: { content, clientMessageId, attachments },
});

/** `thinkingLevel`: mức người dùng đã chọn, áp dụng cho cả tin gửi mới lẫn gửi lại */
export function useAssistantChat(thinkingLevel?: AssistantThinkingLevel) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [entries, setEntries] = useState<AssistantChatEntry[]>([]);
  const [isStreaming, setStreaming] = useState(false);
  const [sendError, setSendError] = useState('');
  const [load, setLoad] = useState({ loading: false, error: false });
  const conversationRef = useRef<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const loadRef = useRef(0);
  // Tin gửi hỏng trước khi server nhận: gửi lại đúng nội dung thì giữ clientMessageId để không nhân đôi
  const unsentRef = useRef<{ content: string; conversationId: string | null; clientMessageId: string; files: string } | null>(null);

  const { draftActions, runDraftAction, refreshDrafts } = useAssistantDrafts(conversationRef, setEntries);

  const switchConversation = useCallback((id: string | null) => {
    conversationRef.current = id;
    setConversationId(id);
  }, []);

  /** Bỏ luồng đang chạy: sự kiện đến muộn bị bỏ qua */
  const abandon = useCallback(() => {
    const controller = controllerRef.current;
    controllerRef.current = null;
    controller?.abort();
    setStreaming(false);
  }, []);

  useEffect(() => abandon, [abandon]);

  const runTurn = useCallback(
    async (turn: Turn, onAccepted: () => void): Promise<TurnOutcome> => {
      const controller = new AbortController();
      controllerRef.current = controller;
      setStreaming(true);
      setSendError('');
      let accepted = false;
      let finished = false;
      let hasDraft = false;
      let error = '';
      const isCurrent = () => controllerRef.current === controller;
      const patchReply = (patch: (entry: AssistantChatEntry) => AssistantChatEntry) =>
        setEntries((list) => list.map((e) => (e.key === turn.replyKey ? patch(e) : e)));

      // Đang được hướng dẫn: báo mã kịch bản và bước để APEX hiểu "ô này"
      const { tour, step } = useGuideStore.getState();
      const guide = tour ? { id: tour.id, step } : undefined;

      try {
        await streamAssistantMessage(
          {
            conversationId: conversationRef.current,
            content: turn.content,
            clientMessageId: turn.clientMessageId,
            context: { path: pathname.slice(0, 200), guide },
            attachmentIds: turn.attachments.map((a) => a.id),
            thinkingLevel,
          },
          {
            signal: controller.signal,
            onEvent: (event) => {
              if (!isCurrent()) return;
              if (event.event === 'meta') {
                accepted = true;
                switchConversation(event.data.conversationId);
                patchReply((entry) => ({ ...entry, messageId: event.data.messageId }));
                onAccepted();
                return;
              }
              if (event.event === 'done' || event.event === 'error') finished = true;
              if (event.event === 'draft') hasDraft = true;
              patchReply((entry) => applyStreamEvent(entry, event));
            },
          },
        );
        // Luồng đóng mà không có `done` hay `error`: kết nối bị cắt
        if (!finished && !controller.signal.aborted) error = ASSISTANT_ERROR_MAP.ASSISTANT_UNAVAILABLE;
      } catch (err) {
        error = assistantErrorMessage(err);
        // Bị tắt hoặc mất quyền giữa chừng: cửa sổ sẽ tự ẩn khi trạng thái tải lại, nên báo bằng thông báo nổi
        if (err instanceof AssistantRequestError && err.status === 403) toast.error(error);
      }

      const aborted = controller.signal.aborted;
      if (isCurrent()) {
        controllerRef.current = null;
        setStreaming(false);
        setSendError('');
        if (!finished) {
          patchReply((e) => ({ ...e, status: aborted ? 'cancelled' : 'error', errorMessage: aborted ? undefined : error, runningTool: null }));
        }
        // Nháp mới có thể thay thế nháp cũ ở tin trước
        if (hasDraft) void refreshDrafts().catch(() => undefined);
      }
      void queryClient.invalidateQueries({ queryKey: [ASSISTANT_STATUS_KEY] });
      void queryClient.invalidateQueries({ queryKey: [ASSISTANT_CONVERSATIONS_KEY] });
      return { accepted, aborted, error };
    },
    [pathname, queryClient, refreshDrafts, switchConversation, thinkingLevel],
  );

  /** Xong khi server đã nhận tin; ném lỗi khi chưa nhận để ô nhập giữ nguyên nội dung */
  const send = useCallback(
    (content: string, attachments: AssistantAttachment[] = []) =>
      new Promise<void>((resolve, reject) => {
        if (controllerRef.current) {
          setSendError('Trợ lý đang trả lời, hãy chờ xong hoặc bấm Dừng trả lời.');
          reject(new Error('busy'));
          return;
        }
        const previous = unsentRef.current;
        const files = attachments.map((a) => a.id).join(',');
        const reuse = previous && previous.content === content && previous.files === files && previous.conversationId === conversationRef.current;
        const clientMessageId = reuse ? previous.clientMessageId : crypto.randomUUID();
        unsentRef.current = null;
        const turn: Turn = { content, clientMessageId, replyKey: `a-${clientMessageId}`, attachments };
        const userKey = `u-${clientMessageId}`;
        const startedIn = conversationRef.current;
        setEntries((list) => [...list, { key: userKey, role: 'user', content, status: 'ok', drafts: [], tables: [], tours: [], choices: [], attachments }, replyPlaceholder(turn)]);

        void runTurn(turn, resolve).then((outcome) => {
          if (outcome.accepted) return;
          setEntries((list) => list.filter((e) => e.key !== userKey && e.key !== turn.replyKey));
          unsentRef.current = { content, conversationId: startedIn, clientMessageId, files };
          if (!outcome.aborted) setSendError(outcome.error);
          reject(new Error(outcome.error || 'aborted'));
        });
      }),
    [runTurn],
  );

  const retry = useCallback(
    (failed: AssistantChatEntry) => {
      if (controllerRef.current || !failed.retry) return;
      const turn: Turn = { ...failed.retry, replyKey: `a-${failed.retry.clientMessageId}-${Date.now()}` };
      const next = replyPlaceholder(turn);
      setEntries((list) =>
        list.flatMap((e) => {
          if (e.key !== failed.key) return [e];
          // Tin hỏng đã có thẻ nháp, bảng hoặc thẻ chỉ dẫn thì giữ lại, câu trả lời mới nằm ngay sau
          return e.drafts.length || e.tables.length || e.tours.length ? [{ ...e, retry: undefined }, next] : [next];
        }),
      );
      void runTurn(turn, () => undefined);
    },
    [runTurn],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  const openConversation = useCallback(
    (id: string) => {
      abandon();
      switchConversation(id);
      setEntries([]);
      setSendError('');
      setLoad({ loading: true, error: false });
      const ticket = ++loadRef.current;
      getAssistantConversation(id)
        .then((detail) => {
          if (ticket !== loadRef.current) return;
          setEntries(detail.messages.map(toChatEntry));
          setLoad({ loading: false, error: false });
        })
        .catch(() => {
          if (ticket === loadRef.current) setLoad({ loading: false, error: true });
        });
    },
    [abandon, switchConversation],
  );

  const newConversation = useCallback(() => {
    abandon();
    loadRef.current += 1;
    switchConversation(null);
    setEntries([]);
    setSendError('');
    setLoad({ loading: false, error: false });
  }, [abandon, switchConversation]);

  const setFeedback = useCallback(
    (key: string, feedback: AssistantFeedback) => setEntries((list) => list.map((e) => (e.key === key ? { ...e, feedback } : e))),
    [],
  );

  return {
    conversationId,
    entries,
    isStreaming,
    isLoading: load.loading,
    loadFailed: load.error,
    sendError,
    send,
    retry,
    stop,
    openConversation,
    newConversation,
    draftActions,
    runDraftAction,
    setFeedback,
  };
}
