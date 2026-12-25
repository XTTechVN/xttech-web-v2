// POST /assistant/messages và /assistant/chat-turns (SSE). Nơi duy nhất dùng `@microsoft/fetch-event-source`.
import { EventStreamContentType, fetchEventSource } from '@microsoft/fetch-event-source';
import { BASE_API_URL } from '@/config/app';
import { useAuthStore } from '@/stores';
import { getMe } from '@/actions/me';
import type { AssistantChatTurnCreate, AssistantMessageCreate, AssistantStreamEvent } from '@/types';

/** Lỗi trước khi luồng bắt đầu (HTTP status thật) */
export class AssistantRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AssistantRequestError';
  }
}

const EVENT_NAMES: ReadonlyArray<string> = ['meta', 'delta', 'tool', 'draft', 'table', 'card', 'tour', 'choices', 'doors', 'doors_edited', 'project', 'studio_design', 'done', 'error'];

interface StreamOptions {
  signal: AbortSignal;
  onEvent: (event: AssistantStreamEvent) => void;
}

async function toRequestError(response: Response): Promise<AssistantRequestError> {
  let code = '';
  let message = '';
  try {
    const body: { details?: { code?: string; message?: string } | unknown[] } = await response.json();
    // 422 trả `details` dạng mảng: không có mã, dùng thông điệp chung
    if (body.details && !Array.isArray(body.details)) {
      code = body.details.code ?? '';
      message = body.details.message ?? '';
    }
  } catch {
    // thân không phải JSON (trang lỗi của proxy)
  }
  return new AssistantRequestError(response.status, code, message);
}

function openStream(path: string, body: AssistantMessageCreate | AssistantChatTurnCreate, { signal, onEvent }: StreamOptions) {
  return fetchEventSource(`${BASE_API_URL}/api/v1/assistant/${path}`, {
    method: 'POST',
    headers: {
      accept: EventStreamContentType,
      Authorization: `Bearer ${useAuthStore.getState().accessToken}`,
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(body),
    signal,
    // Mặc định thư viện gửi lại POST khi tab được hiện lại: phải tắt
    openWhenHidden: true,
    onopen: async (response) => {
      if (response.ok && response.headers.get('content-type')?.startsWith(EventStreamContentType)) return;
      throw await toRequestError(response);
    },
    onmessage: (message) => {
      // Dòng ping giữ kết nối tạo ra tin rỗng
      if (!message.data || !EVENT_NAMES.includes(message.event)) return;
      onEvent({ event: message.event, data: JSON.parse(message.data) } as AssistantStreamEvent);
    },
    // Luôn ném: mặc định thư viện tự thử lại, với POST tạo tin nhắn là không được
    onerror: (error) => {
      throw error;
    },
  });
}

async function streamWithRefresh(path: string, body: AssistantMessageCreate | AssistantChatTurnCreate, options: StreamOptions): Promise<void> {
  if (options.signal.aborted) return;
  try {
    await openStream(path, body, options);
  } catch (error) {
    if (!(error instanceof AssistantRequestError) || error.status !== 401) throw error;
    // Gọi một API qua axios để interceptor làm mới token, rồi thử lại đúng một lần (an toàn nhờ clientMessageId)
    await getMe();
    if (!options.signal.aborted) await openStream(path, body, options);
  }
}

export const streamAssistantMessage = (body: AssistantMessageCreate, options: StreamOptions): Promise<void> =>
  streamWithRefresh('messages', body, options);

/** Lượt `@APEX` trong Tin nhắn: mọi kiểm tra chạy trước khi mở luồng, lỗi là `AssistantRequestError` với HTTP status thật */
export const streamAssistantChatTurn = (body: AssistantChatTurnCreate, options: StreamOptions): Promise<void> =>
  streamWithRefresh('chat-turns', body, options);
