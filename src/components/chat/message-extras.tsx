import { cn } from '@/utils/cn';
import { hrefOf, splitLinks } from '@/utils/chat-link';
import type { ChatMention, ChatReplyRef } from '@/types';

const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Chữ thường của tin: đường link thành thẻ `<a>` mở tab mới */
function Linked({ text }: { text: string }) {
  return splitLinks(text).map((part, i) =>
    part.url ? (
      <a key={i} href={hrefOf(part.text)} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}

/** Nội dung tin: link bấm được, `@Tên` của người được tag in đậm, cùng màu với link */
export function MentionText({ text, mentions }: { text: string; mentions?: ChatMention[] }) {
  if (!mentions || mentions.length === 0) return <Linked text={text} />;
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const parts = text.split(new RegExp(`(@(?:${names.map((m) => escapeRe(m.name)).join('|')}))`, 'g'));
  return (
    <>
      {parts.map((part, i) => {
        const hit = part.startsWith('@') ? names.find((m) => `@${m.name}` === part) : undefined;
        if (!hit) return <Linked key={i} text={part} />;
        return (
          <span key={i} className="font-semibold text-primary">
            {part}
          </span>
        );
      })}
    </>
  );
}

/** Khối trích dẫn tin được trả lời, nằm trên nội dung; bấm để cuộn tới tin gốc */
export function ReplyQuote({ reply, mine, onJump, tucked }: { reply: ChatReplyRef; mine: boolean; onJump?: () => void; tucked?: boolean }) {
  return (
    <button
      type="button"
      onClick={onJump}
      disabled={!onJump}
      aria-label={`Tin trả lời ${reply.name}: ${reply.text}`}
      className={cn(
        'block max-w-full min-w-[9rem] bg-slate-200 px-3 text-left text-slate-600 enabled:active:bg-slate-300 md:enabled:hover:bg-slate-300/80',
        // tucked: chui xuống dưới bong bóng trả lời để hai khối liền nhau
        tucked ? 'rounded-t-control rounded-b-none pb-4 pt-1.5 -mb-3' : 'mb-1 rounded-control py-1.5',
        mine ? 'ml-auto' : 'mr-auto',
      )}
    >
      <span className="block truncate text-xs font-semibold">{reply.name}</span>
      <span className="line-clamp-2 text-xs [overflow-wrap:anywhere]">{reply.text || 'Tin nhắn'}</span>
    </button>
  );
}
