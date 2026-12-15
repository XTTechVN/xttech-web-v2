import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components';
import { PROJECT_STATUS_MAP } from '@/config/project';
import { cn } from '@/utils/cn';
import type { ChatMention, ChatProjectRef, ChatReplyRef, ProjectStatus } from '@/types';

const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Nội dung tin: `@Tên` của người được tag in đậm (của mình thì thêm nền để nhìn ra) */
export function MentionText({ text, mentions, meId, mine }: { text: string; mentions?: ChatMention[]; meId: string; mine: boolean }) {
  if (!mentions || mentions.length === 0) return <>{text}</>;
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const parts = text.split(new RegExp(`(@(?:${names.map((m) => escapeRe(m.name)).join('|')}))`, 'g'));
  return (
    <>
      {parts.map((part, i) => {
        const hit = part.startsWith('@') ? names.find((m) => `@${m.name}` === part) : undefined;
        if (!hit) return part;
        return (
          <span key={i} className={cn('font-semibold', hit.id === meId && 'rounded bg-amber-200/80 px-0.5 text-amber-950', hit.id !== meId && !mine && 'text-primary')}>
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
        tucked ? 'rounded-t-[14px] rounded-b-none pb-4 pt-1.5 -mb-3' : 'mb-1 rounded-[14px] py-1.5',
        mine ? 'ml-auto' : 'mr-auto',
      )}
    >
      <span className="block truncate text-xs font-semibold">{reply.name}</span>
      <span className="line-clamp-2 text-xs [overflow-wrap:anywhere]">{reply.text || 'Tin nhắn'}</span>
    </button>
  );
}

/** Thẻ dự án đính kèm (ảnh chụp mã, tên, trạng thái lúc gửi). Chỉ bấm mở được khi người xem có quyền xem dự án */
export function ProjectCard({ project, canOpen }: { project: ChatProjectRef; canOpen: boolean }) {
  const status = PROJECT_STATUS_MAP[project.status as ProjectStatus];
  const body = (
    <>
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs tabular-nums text-slate-500">{project.code}</span>
        {canOpen && <ArrowUpRight size={14} aria-hidden className="flex-none text-slate-500" />}
      </span>
      <span className="mt-0.5 line-clamp-2 block text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{project.name}</span>
      {status && (
        <span className="mt-1.5 block">
          <Badge variant={status.variant} size="sm">
            {status.label}
          </Badge>
        </span>
      )}
    </>
  );
  const cls = 'block w-60 max-w-full rounded-block border border-slate-200 bg-white px-3 py-2 text-left shadow-sm';
  return canOpen ? (
    <Link href={`/app/projects/${project.id}`} aria-label={`Mở dự án ${project.code} ${project.name}`} className={cn(cls, 'active:bg-slate-50 md:hover:bg-slate-50')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
