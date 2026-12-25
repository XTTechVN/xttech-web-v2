// Máy trạng thái của một cửa sổ trợ lý: gửi, nhận luồng, dừng, thử lại, mở cuộc trò chuyện cũ
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getAssistantConversation } from '@/actions/assistant';
import { AssistantRequestError, streamAssistantMessage } from '@/actions/assistant/stream';
import { APEX_DOOR_TOOL_NAMES, ASSISTANT_ERROR_MAP } from '@/config/assistant';
import { useGuideStore } from '@/stores/useGuideStore';
import { applyStreamEvent, assistantErrorMessage, placeDoorBatch, placeDoorEdit, toChatEntry, toDoorEdit } from '@/utils/assistant';
import { invalidateProjectDoorData, projectIdFromPath } from '@/utils/project-doors';
import { applyStudioDesign, studioContextFor } from '@/utils/studio-apex';
import type {
  ApexBatchUndoResult,
  ApexEditUndoResult,
  AssistantAttachment,
  AssistantChatEntry,
  AssistantDraft,
  AssistantFeedback,
  AssistantPendingDrawing,
  AssistantProjectRef,
  AssistantStudioDesignEntry,
  AssistantThinkingLevel,
} from '@/types';
import { useAssistantDrafts } from './use-assistant-drafts';
import { ASSISTANT_STATUS_KEY } from './use-assistant-status';
import { useCan } from './use-can';
import { PREVIEW_SYNC_PERMISSION, startPositionPreviewSync } from './use-position-preview-sync';

export const ASSISTANT_CONVERSATIONS_KEY = 'assistant-conversations';

interface Turn {
  content: string;
  clientMessageId: string;
  replyKey: string;
  attachments: AssistantAttachment[];
  /** Dự án đang mở lúc gửi: gửi lại vẫn vào đúng dự án đó */
  projectId?: number;
  pendingDrawing?: AssistantPendingDrawing;
  continueDraftId?: string;
}

/** Phần thêm của một tin do giao diện tự gửi (đọc bản vẽ, tạo cửa tiếp) */
export interface AssistantSendExtra {
  projectId?: number;
  pendingDrawing?: AssistantPendingDrawing;
  continueDraftId?: string;
  /** Mã tin cố định để gửi lại không nhân đôi */
  clientMessageId?: string;
}

export type AssistantSend = (content: string, attachments?: AssistantAttachment[], extra?: AssistantSendExtra) => Promise<void>;

interface ChatOptions {
  /** Máy chủ đã xác định dự án và câu trả lời đã xong */
  onProject?: (project: AssistantProjectRef) => void;
  onDraftConfirmed?: (draft: AssistantDraft) => void;
}

interface TurnOutcome {
  accepted: boolean;
  aborted: boolean;
  error: string;
}

const replyPlaceholder = ({ replyKey, ...retry }: Turn): AssistantChatEntry => ({
  key: replyKey,
  role: 'assistant',
  content: '',
  status: 'streaming',
  drafts: [],
  tables: [],
  tours: [],
  choices: [],
  doorBatches: [],
  doorEdits: [],
  retry,
});

/** `thinkingLevel`: mức người dùng đã chọn, áp dụng cho cả tin gửi mới lẫn gửi lại */
export function useAssistantChat(thinkingLevel?: AssistantThinkingLevel, options?: ChatOptions) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const { can } = useCan();
  const canSyncPreview = can(PREVIEW_SYNC_PERMISSION);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [entries, setEntries] = useState<AssistantChatEntry[]>([]);
  const [isStreaming, setStreaming] = useState(false);
  const [sendError, setSendError] = useState('');
  const [load, setLoad] = useState({ loading: false, error: false });
  const conversationRef = useRef<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const loadRef = useRef(0);
  // Tin gửi hỏng trước khi server nhận: gửi lại đúng nội dung thì giữ clientMessageId để không nhân đôi
  const unsentRef = useRef<{ content: string; conversationId: string | null; clientMessageId: string; files: string; projectId?: number } | null>(null);

  const onDraftConfirmed = useCallback((draft: AssistantDraft) => optionsRef.current?.onDraftConfirmed?.(draft), []);
  const { draftActions, runDraftAction, refreshDrafts } = useAssistantDrafts(conversationRef, setEntries, onDraftConfirmed);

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
      let touchedDoorsProject: number | undefined;
      let turnProject = turn.projectId;
      let resolved: AssistantProjectRef | undefined;
      let error = '';
      const isCurrent = () => controllerRef.current === controller;
      const ticket = loadRef.current;
      const isCurrentConversation = () => ticket === loadRef.current;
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
            context: {
              path: pathname.slice(0, 200),
              guide,
              projectId: turn.projectId,
              pendingDrawing: turn.pendingDrawing,
              continueDraftId: turn.continueDraftId,
              studio: studioContextFor(turn.projectId), // chụp lúc gửi, gửi lại thì chụp bản mới
            },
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
              // Công cụ đã chạy thì dữ liệu dự án có thể đã đổi, kể cả khi mất sự kiện `doors`, `doors_edited` sau đó
              if (event.event === 'tool' && APEX_DOOR_TOOL_NAMES.includes(event.data.name)) touchedDoorsProject = turnProject;
              if (event.event === 'project') {
                resolved = event.data;
                turnProject = event.data.projectId;
                return;
              }
              if (event.event === 'studio_design') {
                const studio = applyStudioDesign(event.data);
                patchReply((entry) => ({
                  ...entry,
                  studioDesigns: [...(entry.studioDesigns ?? []).filter((item) => item.design.designId !== studio.design.designId), studio],
                }));
                return;
              }
              if (event.event === 'doors') {
                invalidateProjectDoorData(event.data.projectId);
                if (canSyncPreview) void startPositionPreviewSync(event.data.projectId);
                setEntries((list) => placeDoorBatch(list, turn.replyKey, event.data));
                return;
              }
              if (event.event === 'doors_edited') {
                const edit = toDoorEdit(event.data);
                if (!edit) return;
                invalidateProjectDoorData(edit.projectId);
                if (canSyncPreview) void startPositionPreviewSync(edit.projectId);
                setEntries((list) => placeDoorEdit(list, turn.replyKey, edit));
                return;
              }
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
      if (touchedDoorsProject) invalidateProjectDoorData(touchedDoorsProject);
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
      if (resolved && finished && !aborted && isCurrentConversation()) optionsRef.current?.onProject?.(resolved);
      return { accepted, aborted, error };
    },
    [canSyncPreview, pathname, queryClient, refreshDrafts, switchConversation, thinkingLevel],
  );

  /** Xong khi server đã nhận tin; ném lỗi khi chưa nhận để ô nhập giữ nguyên nội dung */
  const send = useCallback<AssistantSend>(
    (content, attachments = [], extra = {}) =>
      new Promise<void>((resolve, reject) => {
        if (controllerRef.current) {
          setSendError('Trợ lý đang trả lời, hãy chờ xong hoặc bấm Dừng trả lời.');
          reject(new Error('busy'));
          return;
        }
        const previous = unsentRef.current;
        const files = attachments.map((a) => a.id).join(',');
        const projectId = extra.projectId ?? projectIdFromPath(pathname);
        const reuse = previous && previous.content === content && previous.files === files && previous.projectId === projectId && previous.conversationId === conversationRef.current;
        const clientMessageId = extra.clientMessageId ?? (reuse ? previous.clientMessageId : crypto.randomUUID());
        unsentRef.current = null;
        const { pendingDrawing, continueDraftId } = extra;
        const turn: Turn = { content, clientMessageId, replyKey: `a-${clientMessageId}`, attachments, projectId, pendingDrawing, continueDraftId };
        const userKey = `u-${clientMessageId}`;
        const startedIn = conversationRef.current;
        setEntries((list) => [...list, { key: userKey, role: 'user', content, status: 'ok', drafts: [], tables: [], tours: [], choices: [], doorBatches: [], doorEdits: [], attachments }, replyPlaceholder(turn)]);

        void runTurn(turn, resolve).then((outcome) => {
          if (outcome.accepted) return;
          setEntries((list) => list.filter((e) => e.key !== userKey && e.key !== turn.replyKey));
          unsentRef.current = { content, conversationId: startedIn, clientMessageId, files, projectId };
          if (!outcome.aborted) setSendError(outcome.error);
          reject(new Error(outcome.error || 'aborted'));
        });
      }),
    [pathname, runTurn],
  );

  const retry = useCallback(
    (failed: AssistantChatEntry) => {
      if (controllerRef.current || !failed.retry) return;
      const turn: Turn = { ...failed.retry, replyKey: `a-${failed.retry.clientMessageId}-${Date.now()}` };
      const next = replyPlaceholder(turn);
      setEntries((list) =>
        list.flatMap((e) => {
          if (e.key !== failed.key) return [e];
          // Tin hỏng đã có thẻ nháp, bảng, thẻ chỉ dẫn, thẻ đính kèm, loạt cửa hoặc lần sửa cửa thì giữ lại, câu trả lời mới nằm ngay sau
          return e.drafts.length || e.tables.length || e.tours.length || e.doorBatches.length || e.doorEdits.length || e.studioDesigns?.length || e.cards?.length ? [{ ...e, retry: undefined }, next] : [next];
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

  const setBatchUndone = useCallback(
    (batchId: string, undo: ApexBatchUndoResult) =>
      setEntries((list) =>
        list.map((e) =>
          e.doorBatches.some((batch) => batch.batchId === batchId)
            ? { ...e, doorBatches: e.doorBatches.map((batch) => (batch.batchId === batchId ? { ...batch, undo } : batch)) }
            : e,
        ),
      ),
    [],
  );

  const setEditUndone = useCallback(
    (editId: string, undo: ApexEditUndoResult) =>
      setEntries((list) =>
        list.map((e) =>
          e.doorEdits.some((edit) => edit.editId === editId)
            ? { ...e, doorEdits: e.doorEdits.map((edit) => (edit.editId === editId ? { ...edit, undo } : edit)) }
            : e,
        ),
      ),
    [],
  );

  const setStudioDesign = useCallback(
    (next: AssistantStudioDesignEntry) =>
      setEntries((list) =>
        list.map((e) =>
          e.studioDesigns?.some((item) => item.design.designId === next.design.designId)
            ? { ...e, studioDesigns: e.studioDesigns.map((item) => (item.design.designId === next.design.designId ? next : item)) }
            : e,
        ),
      ),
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
    setBatchUndone,
    setEditUndone,
    setStudioDesign,
  };
}
