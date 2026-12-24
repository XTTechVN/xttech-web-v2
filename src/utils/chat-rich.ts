import { ASSISTANT_NAME } from '@/config/assistant';
import { previewOf } from '@/utils/chat-link';
import type { ChatApexRich, ChatItemRef, ChatItemRow, ChatMention, ChatMessageView, ChatProjectRef, ChatReplyRef, ChatRich } from '@/types';

const REPLY_PREVIEW_CHARS = 120;

/** Bỏ dấu và hạ chữ thường để lọc tên tiếng Việt */
export const fold = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/** Nhãn ngắn của bản ghi đính kèm, dùng làm nội dung xem trước của tin */
export const itemLabel = (item: ChatItemRef): string => (item.kind === 'location' ? `Vị trí ${item.title}` : item.title);

export const projectLabel = (project: ChatProjectRef): string => `Dự án ${project.code}`;

/** Chỉ giữ người còn được nhắc trong nội dung (người dùng có thể đã xóa `@Tên` sau khi chọn) */
export const mentionsIn = (text: string, mentions: ChatMention[]): ChatMention[] => mentions.filter((m) => text.includes(`@${m.name}`));

/** Nội dung tin (sẽ được mã hóa): tin chữ thường giữ nguyên chuỗi, có trả lời / tag / dự án / gói APEX thì gói thành JSON */
export const richMessageText = (text: string, rich: ChatRich): string => {
  const mentions = rich.mentions && rich.mentions.length ? mentionsIn(text, rich.mentions) : undefined;
  const preview = previewOf(rich.preview, text);
  const extras: ChatRich = {
    ...(rich.reply ? { reply: rich.reply } : {}),
    ...(mentions && mentions.length ? { mentions } : {}),
    ...(rich.project ? { project: rich.project } : {}),
    ...(rich.item ? { item: rich.item } : {}),
    ...(rich.apex ? { apex: rich.apex } : {}),
    ...(preview ? { preview } : {}),
  };
  return Object.keys(extras).length === 0 ? text : JSON.stringify({ t: 'msg', text, ...extras });
};

const isReply = (v: unknown): v is ChatReplyRef => !!v && typeof v === 'object' && typeof (v as ChatReplyRef).id === 'number' && typeof (v as ChatReplyRef).name === 'string' && typeof (v as ChatReplyRef).text === 'string';
const isMention = (v: unknown): v is ChatMention => !!v && typeof v === 'object' && typeof (v as ChatMention).id === 'string' && typeof (v as ChatMention).name === 'string';
const isProject = (v: unknown): v is ChatProjectRef =>
  !!v && typeof v === 'object' && typeof (v as ChatProjectRef).id === 'number' && typeof (v as ChatProjectRef).code === 'string' && typeof (v as ChatProjectRef).name === 'string' && typeof (v as ChatProjectRef).status === 'string';
const ITEM_KINDS = ['leave', 'complaint', 'attendance', 'document', 'customer', 'location'];
const isItem = (v: unknown): v is ChatItemRef => {
  const i = v as ChatItemRef;
  return !!i && typeof i === 'object' && ITEM_KINDS.includes(i.kind) && (typeof i.id === 'number' || typeof i.id === 'string') && typeof i.title === 'string' && typeof i.detail === 'string' && typeof i.status === 'string' && (i.person == null || typeof i.person === 'string') && (i.avatar == null || typeof i.avatar === 'string') && (i.kind !== 'location' || (typeof i.lat === 'number' && typeof i.lng === 'number'));
};
const isApexRich = (v: unknown): v is ChatApexRich =>
  !!v && typeof v === 'object' && Array.isArray((v as ChatApexRich).drafts) && typeof (v as ChatApexRich).tableShown === 'boolean';
const apexRichOf = (v: ChatApexRich): ChatApexRich => ({
  drafts: v.drafts.filter((d): d is { kind: string } => !!d && typeof d === 'object' && typeof (d as { kind: unknown }).kind === 'string'),
  tableShown: v.tableShown,
  ...(typeof v.cardCount === 'number' && v.cardCount > 0 ? { cardCount: v.cardCount } : {}),
});
const isRow = (v: unknown): v is ChatItemRow =>
  !!v && typeof v === 'object' && typeof (v as ChatItemRow).label === 'string' && typeof (v as ChatItemRow).detail === 'string' && typeof (v as ChatItemRow).status === 'string';

/** Tách nội dung chữ khỏi gói mở rộng; chuỗi không phải gói thì trả nguyên */
export const parseRich = (raw: string): { text: string } & ChatRich => {
  if (!raw.startsWith('{"t":"msg"')) return { text: raw };
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (v.t !== 'msg' || typeof v.text !== 'string') return { text: raw };
    return {
      text: v.text,
      reply: isReply(v.reply) ? v.reply : undefined,
      mentions: Array.isArray(v.mentions) ? v.mentions.filter(isMention) : undefined,
      project: isProject(v.project) ? v.project : undefined,
      item: isItem(v.item) ? { ...v.item, person: v.item.person ?? undefined, avatar: v.item.avatar ?? undefined, rows: Array.isArray(v.item.rows) ? v.item.rows.filter(isRow) : undefined } : undefined,
      apex: isApexRich(v.apex) ? apexRichOf(v.apex) : undefined,
      preview: previewOf(v.preview, v.text),
    };
  } catch {
    return { text: raw };
  }
};

/** Tin giải mã được là gói mở rộng thì tách ra. `text` là chữ; tin chỉ có dự án thì `text` là nhãn ngắn để xem trước */
export const withRich = (view: ChatMessageView): ChatMessageView => {
  if (view.text === null || view.file || view.call) return view;
  const { text, reply, mentions, project, item, apex, preview } = parseRich(view.text);
  if (text === view.text) return view;
  return { ...view, text: text || (project ? projectLabel(project) : item ? itemLabel(item) : ''), reply, mentions, project, item, apexRich: apex, preview };
};

/** Dòng xem trước ở danh sách cuộc trò chuyện: câu trả lời của APEX có tiền tố "APEX: " */
export const previewText = (view: ChatMessageView): string | null =>
  view.apex?.role === 'reply' && !view.recalledAt && view.text !== null ? `${ASSISTANT_NAME}: ${view.text}` : view.text;

/** Đoạn đầu của tin để trích dẫn khi trả lời */
export const replyRefOf = (message: ChatMessageView, name: string): ChatReplyRef => ({
  id: message.id,
  name,
  text: (message.text ?? '').replace(/\s+/g, ' ').slice(0, REPLY_PREVIEW_CHARS),
});
