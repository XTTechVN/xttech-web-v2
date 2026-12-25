// Lượt gọi @APEX đang chạy ở máy người gọi (chỉ trong bộ nhớ, sống ngoài component): chuyển cuộc trò chuyện, đóng cửa sổ
// chat nhanh hay sang trang khác trong app không dừng lượt. Xong lượt thì tự mã hóa và đăng câu trả lời vào cuộc trò chuyện.
import { create } from 'zustand';
import type { InfiniteData } from '@tanstack/react-query';
import { getChatAttachment, getChatMessages, sendChatMessage } from '@/actions/chat';
import { streamAssistantChatTurn } from '@/actions/assistant/stream';
import { openAttachment } from '@/components/chat/use-attachment-url';
import {
  APEX_CONTEXT_EXTRA_PAGES,
  APEX_CONTEXT_LIMIT,
  APEX_FILES_MAX_BYTES,
  APEX_CALL_MAX_AGE_MS, APEX_FILES_TIME_BUDGET_MS,
  APEX_POST_FAILED,
  ASSISTANT_ERROR_MAP,
} from '@/config/assistant';
import { applyStreamEvent, assistantErrorMessage } from '@/utils/assistant';
import { APEX_DRAFTS_KEY, apexReplyFile, apexReplyText, collectApexContext, stripApexToken, type ApexFilePick } from '@/utils/chat-apex';
import { applyMessage, messagesKey, type MessagePageView } from '@/utils/chat-cache';
import { encryptForSend, toMessageView } from '@/utils/chat-decrypt';
import { withRich } from '@/utils/chat-rich';
import { blobToBase64 } from '@/utils/file';
import queryClient from '@/utils/query';
import type {
  AssistantChatContextLine,
  AssistantChatEntry,
  AssistantChatFile,
  AssistantCard,
  AssistantChatFileSkip,
  AssistantTable,
  ChatApexTurn,
  ChatConversationView,
  ChatMessageView,
} from '@/types';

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
  /** Thẻ xem trước của câu trả lời đã đăng, theo id tin trả lời: như `tables`, chỉ trong phiên này */
  cards: Record<number, AssistantCard[]>;
  /** Thẻ đang gửi / đã gửi, theo `cardSendKey`: chống gửi hai lần */
  sentCards: Record<string, 'sending' | 'sent'>;
  /** `null`: gửi lỗi, cho gửi lại */
  setCardState: (key: string, state: 'sending' | 'sent' | null) => void;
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

/**
 * Ngữ cảnh lấy từ bộ nhớ đệm tin đã giải mã; chưa đủ thì tải thêm tối đa vài trang cũ hơn (không ghi vào bộ nhớ đệm).
 * Trả kèm `pool` (mọi tin đã giải mã đã xem qua) để tìm tin được trả lời mà không tải thêm.
 */
async function gatherContext(
  conversation: ChatConversationView,
  callId: number,
  replyId?: number,
): Promise<{ lines: AssistantChatContextLine[]; pool: ChatMessageView[] }> {
  const cache = queryClient.getQueryData<InfiniteData<MessagePageView>>(messagesKey(conversation));
  let pool = cache?.pages.flatMap((page) => page.items) ?? [];
  let hasMore = cache ? (cache.pages[cache.pages.length - 1]?.hasMore ?? false) : true;
  let lines = collectApexContext(pool, callId, replyId);
  for (let i = 0; i < APEX_CONTEXT_EXTRA_PAGES && hasMore && lines.length < APEX_CONTEXT_LIMIT; i++) {
    const before = pool.reduce((min, m) => Math.min(min, m.id), callId);
    try {
      const page = await getChatMessages(conversation.id, before);
      pool = [...pool, ...(await Promise.all(page.items.map((m) => toMessageView(conversation, m))))];
      hasMore = page.hasMore;
    } catch {
      break; // gửi phần ngữ cảnh đang có
    }
    lines = collectApexContext(pool, callId, replyId);
  }
  return { lines, pool };
}

/** Phần thời gian chừa lại cho việc tải lượt lên và máy chủ kiểm, sau khi tải xong tệp */
const FILES_RESERVE_MS = 40_000;

/** Chờ `promise` nhưng bỏ ngay khi `signal` dừng (lượt tải đang chạy vẫn chạy nốt ở nền, kết quả bị bỏ) */
const untilAborted = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });

/** Tin được trả lời: có sẵn trong `pool` thì dùng, không thì tải đúng một tin (`before = id + 1`) rồi giải mã; lỗi coi như không có */
async function findReplyTarget(
  conversation: ChatConversationView,
  replyId: number,
  pool: ChatMessageView[],
  signal: AbortSignal | null,
): Promise<ChatMessageView | null> {
  const cached = pool.find((m) => m.id === replyId);
  if (cached || !signal) return cached ?? null;
  try {
    const page = await untilAborted(getChatMessages(conversation.id, replyId + 1, 1), signal);
    const views = await untilAborted(Promise.all(page.items.map((m) => toMessageView(conversation, m))), signal);
    return views.find((m) => m.id === replyId) ?? null;
  } catch {
    return null;
  }
}

/**
 * Tệp của tin mà tin gọi đang trả lời (D16): mảng 0 hoặc 1 phần tử. Tải và giải mã ngay trên máy, gửi bản rõ dạng base64.
 * Không bao giờ ném lỗi: tải/giải mã lỗi hoặc hết ngân sách thời gian thì gửi `skipped: 'unavailable'` để APEX tự báo lý do,
 * lượt vẫn chạy (D15). Ngân sách = min(30 giây, thời gian còn lại của tin gọi trừ phần chừa), để tin gọi không quá 2 phút (M1).
 */
async function gatherFiles(
  conversation: ChatConversationView,
  call: ChatMessageView,
  pool: ChatMessageView[],
  signal: AbortSignal,
): Promise<AssistantChatFile[]> {
  const replyId = call.reply?.id;
  if (!replyId) return [];
  const budget = Math.floor(Math.min(APEX_FILES_TIME_BUDGET_MS, Date.parse(call.createdAt) + APEX_CALL_MAX_AGE_MS - FILES_RESERVE_MS - Date.now()));
  let limited: AbortSignal | null = null;
  try {
    if (budget > 0) limited = AbortSignal.any([signal, AbortSignal.timeout(budget)]);
  } catch {
    // WebView cũ chưa có `AbortSignal.any`: không tải tệp, chỉ báo không tải được
  }

  const pick: ApexFilePick | null = apexReplyFile(await findReplyTarget(conversation, replyId, pool, limited));
  if (!pick) return [];
  const skip = (skipped: AssistantChatFileSkip): AssistantChatFile[] => [{ messageId: pick.messageId, name: pick.name, data: null, skipped }];
  if (pick.skipped) return skip(pick.skipped);
  if (!limited) return skip('unavailable');
  try {
    const blob = await untilAborted(openAttachment({ attachmentId: pick.attachmentId, file: pick.file, load: getChatAttachment }), limited);
    // Kích thước ghi trong tin có thể sai: kiểm lại trên bản rõ để máy chủ không từ chối cả lượt (`APEX_FILES_TOO_LARGE`)
    if (blob.size > APEX_FILES_MAX_BYTES) return skip('too_large');
    if (blob.size === 0) return skip('unavailable');
    const dataUrl = await untilAborted(blobToBase64(blob), limited);
    // Cắt ở dấu phẩy CUỐI: base64 không có dấu phẩy, còn phần `data:<mime>` có thể có (mime do người gửi tệp đặt)
    const comma = dataUrl.lastIndexOf(',');
    const data = comma < 0 ? '' : dataUrl.slice(comma + 1);
    return data ? [{ messageId: pick.messageId, name: pick.name, data, skipped: null }] : skip('unavailable');
  } catch {
    return skip('unavailable');
  }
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
    const text = apexReplyText(entry.content, { drafts: entry.drafts.map((d) => ({ kind: d.kind })), tableShown: entry.tables.length > 0, cardCount: entry.cards?.length });
    try {
      const saved = await sendChatMessage(conversation.id, { ...(await encryptForSend(conversation, meId, text)), apexCallMessageId: call.id });
      set((s) => ({
        runs: without(s.runs, call.id),
        tables: entry.tables.length ? { ...s.tables, [saved.id]: entry.tables } : s.tables,
        cards: entry.cards?.length ? { ...s.cards, [saved.id]: entry.cards } : s.cards,
      }));
      applyMessage(queryClient, conversation, withRich({ ...saved, text }), meId, true);
      if (run.turn) void queryClient.invalidateQueries({ queryKey: [APEX_DRAFTS_KEY, run.turn.conversationId] });
    } catch (error) {
      fail(call.id, assistantErrorMessage(error, APEX_POST_FAILED));
    }
  };

  return {
    runs: {},
    tables: {},
    cards: {},
    sentCards: {},

    setCardState: (key, state) =>
      set((s) => {
        const sentCards = { ...s.sentCards };
        if (state) sentCards[key] = state;
        else delete sentCards[key];
        return { sentCards };
      }),

    start: (input) =>
      new Promise<void>((resolve, reject) => {
        const { conversation, call } = input;
        if (controllers.has(call.id)) {
          resolve();
          return;
        }
        const controller = new AbortController();
        controllers.set(call.id, controller);
        const entry: AssistantChatEntry = { key: `apex-${call.id}`, role: 'assistant', content: '', status: 'streaming', drafts: [], tables: [], tours: [], choices: [], doorBatches: [], doorEdits: [] };
        set((s) => ({ runs: { ...s.runs, [call.id]: { callMessageId: call.id, chatConversationId: conversation.id, entry, turn: null, masked: false, phase: 'streaming' } } }));

        let accepted = false;
        let finished = null as 'done' | 'error' | null;
        const run = async () => {
          try {
            const { lines: context, pool } = await gatherContext(conversation, call.id, call.reply?.id);
            const files = await gatherFiles(conversation, call, pool, controller.signal);
            await streamAssistantChatTurn(
              {
                chatConversationId: conversation.id,
                chatMessageId: call.id,
                clientMessageId: crypto.randomUUID(),
                content: stripApexToken(call.text ?? ''),
                context,
                files,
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
