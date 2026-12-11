// Lượt gọi @APEX đang chạy ở máy người gọi (chỉ trong bộ nhớ, sống ngoài component): chuyển cuộc trò chuyện, đóng cửa sổ
// chat nhanh hay sang trang khác trong app không dừng lượt. Xong lượt thì tự mã hóa và đăng câu trả lời vào cuộc trò chuyện.
import { create } from 'zustand';
import type { InfiniteData } from '@tanstack/react-query';
import { getChatMessages, sendChatMessage } from '@/actions/chat';
import { streamAssistantChatTurn } from '@/actions/assistant/stream';
import { APEX_CONTEXT_EXTRA_PAGES, APEX_CONTEXT_LIMIT, APEX_POST_FAILED, ASSISTANT_ERROR_MAP } from '@/config/assistant';
import { applyStreamEvent, assistantErrorMessage } from '@/utils/assistant';
import { APEX_DRAFTS_KEY, apexReplyText, collectApexContext, stripApexToken } from '@/utils/chat-apex';
import { applyMessage, messagesKey, type MessagePageView } from '@/utils/chat-cache';
import { encryptForSend, toMessageView } from '@/utils/chat-decrypt';
import { withRich } from '@/utils/chat-rich';
import queryClient from '@/utils/query';
import type { AssistantChatContextLine, AssistantChatEntry, AssistantTable, ChatApexTurn, ChatConversationView, ChatMessageView } from '@/types';

/** `streaming`: đang nhận luồng; `posting`: đang đăng câu trả lời; `failed`: lỗi giữa luồng hoặc đăng không được */
export type ApexRunPhase = 'streaming' | 'posting' | 'failed';

export interface ApexRun {
  callMessageId: number;
  chatConversationId: number;
  entry: AssistantChatEntry;
  /** Có sau sự kiện `meta`: dùng để thao tác thẻ xác nhận ngay trong bản đang soạn */
  turn: ChatApexTurn | null;
  /** Câu hỏi có dữ liệu nhạy cảm đã bị che (chỉ người gọi thấy thông báo) */
  masked: boolean;
  phase: ApexRunPhase;
}

export interface ApexStartInput {
  conversation: ChatConversationView;
  meId: string;
  /** Tin "@APEX …" vừa gửi (đã giải mã) */
  call: ChatMessageView;
  /** Gọi khi lượt kết thúc theo bất kỳ cách nào (làm mới hạn mức trợ lý) */
  onSettled?: () => void;
}

interface ApexCallState {
  /** Lượt đang chạy hoặc vừa lỗi, theo id tin gọi */
  runs: Record<number, ApexRun>;
  /** Bảng số liệu của câu trả lời đã đăng, theo id tin trả lời: chỉ có trong phiên này, không lưu, không gửi nhóm */
  tables: Record<number, AssistantTable[]>;
  /** Xong khi máy chủ đã nhận lượt (sự kiện `meta`); ném `Error` có thông điệp tiếng Việt nếu bị từ chối trước đó */
  start: (input: ApexStartInput) => Promise<void>;
  stop: (callMessageId: number) => void;
  /** Bỏ bản đang soạn đã lỗi khỏi màn hình */
  dismiss: (callMessageId: number) => void;
}

const controllers = new Map<number, AbortController>();

const without = (runs: Record<number, ApexRun>, id: number) => {
  const next = { ...runs };
  delete next[id];
  return next;
};

/** Ngữ cảnh lấy từ bộ nhớ đệm tin đã giải mã; chưa đủ thì tải thêm tối đa vài trang cũ hơn (không ghi vào bộ nhớ đệm) */
async function gatherContext(conversation: ChatConversationView, callId: number): Promise<AssistantChatContextLine[]> {
  const cache = queryClient.getQueryData<InfiniteData<MessagePageView>>(messagesKey(conversation));
  let pool = cache?.pages.flatMap((page) => page.items) ?? [];
  let hasMore = cache ? (cache.pages[cache.pages.length - 1]?.hasMore ?? false) : true;
  let lines = collectApexContext(pool, callId);
  for (let i = 0; i < APEX_CONTEXT_EXTRA_PAGES && hasMore && lines.length < APEX_CONTEXT_LIMIT; i++) {
    const before = pool.reduce((min, m) => Math.min(min, m.id), callId);
    try {
      const page = await getChatMessages(conversation.id, before);
      pool = [...pool, ...(await Promise.all(page.items.map((m) => toMessageView(conversation, m))))];
      hasMore = page.hasMore;
    } catch {
      break; // gửi phần ngữ cảnh đang có
    }
    lines = collectApexContext(pool, callId);
  }
  return lines;
}

export const useApexCallStore = create<ApexCallState>()((set, get) => {
  const patch = (id: number, update: (run: ApexRun) => ApexRun) =>
    set((s) => (s.runs[id] ? { runs: { ...s.runs, [id]: update(s.runs[id]) } } : s));
  const remove = (id: number) => set((s) => ({ runs: without(s.runs, id) }));
  const fail = (id: number, message: string) =>
    patch(id, (run) => ({ ...run, phase: 'failed', entry: { ...run.entry, status: 'error', errorMessage: message, runningTool: null } }));

  /** Mã hóa và đăng câu trả lời; máy chủ kiểm liên kết với tin gọi và chuyển lượt sang `answered` */
  const post = async ({ conversation, meId, call }: ApexStartInput) => {
    const run = get().runs[call.id];
    if (!run) return;
    patch(call.id, (r) => ({ ...r, phase: 'posting' }));
    const { entry } = run;
    const text = apexReplyText(entry.content, { drafts: entry.drafts.map((d) => ({ kind: d.kind })), tableShown: entry.tables.length > 0 });
    try {
      const saved = await sendChatMessage(conversation.id, { ...(await encryptForSend(conversation, meId, text)), apexCallMessageId: call.id });
      set((s) => ({ runs: without(s.runs, call.id), tables: entry.tables.length ? { ...s.tables, [saved.id]: entry.tables } : s.tables }));
      applyMessage(queryClient, conversation, withRich({ ...saved, text }), meId, true);
      if (run.turn) void queryClient.invalidateQueries({ queryKey: [APEX_DRAFTS_KEY, run.turn.conversationId] });
    } catch (error) {
      fail(call.id, assistantErrorMessage(error, APEX_POST_FAILED));
    }
  };

  return {
    runs: {},
    tables: {},

    start: (input) =>
      new Promise<void>((resolve, reject) => {
        const { conversation, call } = input;
        if (controllers.has(call.id)) {
          resolve();
          return;
        }
        const controller = new AbortController();
        controllers.set(call.id, controller);
        const entry: AssistantChatEntry = { key: `apex-${call.id}`, role: 'assistant', content: '', status: 'streaming', drafts: [], tables: [] };
        set((s) => ({ runs: { ...s.runs, [call.id]: { callMessageId: call.id, chatConversationId: conversation.id, entry, turn: null, masked: false, phase: 'streaming' } } }));

        let accepted = false;
        let finished = null as 'done' | 'error' | null;
        const run = async () => {
          try {
            const context = await gatherContext(conversation, call.id);
            await streamAssistantChatTurn(
              {
                chatConversationId: conversation.id,
                chatMessageId: call.id,
                clientMessageId: crypto.randomUUID(),
                content: stripApexToken(call.text ?? ''),
                context,
              },
              {
                signal: controller.signal,
                onEvent: (event) => {
                  if (event.event === 'meta') {
                    accepted = true;
                    patch(call.id, (r) => ({ ...r, turn: { conversationId: event.data.conversationId, messageId: event.data.messageId }, masked: event.data.masked === true }));
                    resolve();
                    return;
                  }
                  if (event.event === 'done' || event.event === 'error') finished = event.event;
                  patch(call.id, (r) => ({ ...r, entry: applyStreamEvent(r.entry, event) }));
                },
              },
            );
            if (controller.signal.aborted) remove(call.id);
            else if (finished === 'done') await post(input);
            else if (finished === 'error') patch(call.id, (r) => ({ ...r, phase: 'failed' }));
            // Luồng đóng mà không có `done` hay `error`: kết nối bị cắt
            else fail(call.id, ASSISTANT_ERROR_MAP.ASSISTANT_UNAVAILABLE);
          } catch (error) {
            if (!accepted || controller.signal.aborted) {
              // Máy chủ chưa nhận (lỗi 4xx/5xx trước khi mở luồng): tin gọi là tin thường, lỗi hiện ở dòng lỗi của ô nhập
              remove(call.id);
              if (!accepted) reject(new Error(controller.signal.aborted ? '' : assistantErrorMessage(error)));
            } else {
              fail(call.id, assistantErrorMessage(error));
            }
          } finally {
            controllers.delete(call.id);
            if (!accepted) resolve(); // bị dừng trước khi máy chủ nhận: không còn gì để báo
            input.onSettled?.();
          }
        };
        void run();
      }),

    stop: (callMessageId) => controllers.get(callMessageId)?.abort(),

    dismiss: (callMessageId) => {
      if (!controllers.has(callMessageId)) remove(callMessageId);
    },
  };
});
