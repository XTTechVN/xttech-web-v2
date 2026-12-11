// Hàm thuần của APEX: dựng bong bóng, áp sự kiện luồng, định dạng giá trị thẻ nháp
import { isAxiosError } from 'axios';
import { ASSISTANT_ENUM_MAPS, ASSISTANT_ERROR_MAP, ASSISTANT_FALLBACK_ERROR, ASSISTANT_NO_TEXT } from '@/config/assistant';
import { formatCurrency } from '@/utils/currency';
import type { AssistantChatEntry, AssistantDraft, AssistantDraftField, AssistantMessage, AssistantStreamEvent } from '@/types';

export const toChatEntry = (message: AssistantMessage): AssistantChatEntry => ({
  key: `m-${message.id}`,
  role: message.role,
  content: message.attachments.length && message.content === ASSISTANT_NO_TEXT ? '' : message.content,
  status: message.status,
  drafts: message.drafts,
  tables: [],
  hasTable: message.hasTable,
  attachments: message.attachments,
  messageId: message.id,
  feedback: message.feedback,
});

const upsertById = <T extends { id: string }>(list: T[], next: T) =>
  list.some((item) => item.id === next.id) ? list.map((item) => (item.id === next.id ? next : item)) : [...list, next];

export function applyStreamEvent(entry: AssistantChatEntry, { event, data }: AssistantStreamEvent): AssistantChatEntry {
  switch (event) {
    case 'delta':
      return { ...entry, content: entry.content + data.text, runningTool: null };
    case 'tool':
      return { ...entry, runningTool: data.status === 'running' ? data.name : null };
    case 'draft':
      return { ...entry, drafts: upsertById(entry.drafts, data.draft) };
    case 'table':
      return { ...entry, tables: upsertById(entry.tables, data.table) };
    case 'done':
      return { ...entry, status: 'ok', finishReason: data.finishReason, runningTool: null };
    case 'error':
      return { ...entry, status: 'error', errorMessage: data.message, runningTool: null, retry: data.retryable ? entry.retry : undefined };
    default:
      return entry;
  }
}

/** Thay các nháp trên màn hình bằng bản mới nhất (theo id), không đụng nội dung tin */
export function mergeDrafts(entries: AssistantChatEntry[], drafts: AssistantDraft[]): AssistantChatEntry[] {
  const byId = new Map(drafts.map((d) => [d.id, d]));
  return entries.map((entry) =>
    entry.drafts.some((d) => byId.has(d.id)) ? { ...entry, drafts: entry.drafts.map((d) => byId.get(d.id) ?? d) } : entry,
  );
}

/** Thông điệp của server trước, bản đồ theo mã là dự phòng */
export function assistantErrorMessage(error: unknown, fallback = ASSISTANT_FALLBACK_ERROR): string {
  let code = '';
  let message = '';
  if (isAxiosError<{ details?: { code?: string; message?: string } }>(error)) {
    code = error.response?.data?.details?.code ?? '';
    message = error.response?.data?.details?.message ?? '';
  } else if (error && typeof error === 'object' && 'code' in error && 'status' in error) {
    // AssistantRequestError của luồng SSE
    code = String(error.code);
    message = 'message' in error ? String(error.message) : '';
  }
  return message || ASSISTANT_ERROR_MAP[code] || fallback;
}

const LOCAL_ORIGIN = 'https://app.invalid';

/** Chỉ nhận đường dẫn nội bộ dưới /app/ (chặn `//host`, `..`, giao thức lạ); còn lại trả chuỗi rỗng */
export function safeAppPath(url: string): string {
  if (!url.startsWith('/app/')) return '';
  const parsed = new URL(url, LOCAL_ORIGIN);
  return parsed.origin === LOCAL_ORIGIN && parsed.pathname.startsWith('/app/') ? url : '';
}

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const pad = (n: number) => String(n).padStart(2, '0');
const dayText = (date: Date) => `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

export function formatDraftValue(field: AssistantDraftField): string {
  if (field.values?.length) return field.values.join(', ');
  const value = field.value;
  if (!value) return '–';
  switch (field.kind) {
    case 'date': {
      // Dựng theo giờ máy từ YYYY-MM-DD để không lệch ngày
      const [year, month, day] = value.split('-').map(Number);
      return year && month && day ? dayText(new Date(year, month - 1, day)) : value;
    }
    case 'datetime': {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : `${pad(date.getHours())}:${pad(date.getMinutes())} ${dayText(date)}`;
    }
    case 'money':
      return formatCurrency(value);
    case 'percent':
      return `${Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
    case 'enum':
      return (field.enumDomain && ASSISTANT_ENUM_MAPS[field.enumDomain]?.[value]) || value;
    default:
      return value;
  }
}

export const formatCountdown = (seconds: number) => `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
