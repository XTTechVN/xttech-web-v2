'use client';

import { Check, Send } from 'lucide-react';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks/use-can';
import type { AssistantCard } from '@/types';
import { richOfCard } from '@/utils/chat-cards';
import { CHAT_ITEM_KINDS } from '@/utils/chat-items';
import { ItemCard, ProjectCard } from './item-card';

interface Props {
  card: AssistantCard;
  /** Có thì hiện nút gửi; không có là chỉ xem trước */
  send?: { label: string; warning: string; state?: 'sending' | 'sent'; onSend: () => void };
  /** Ghi chú khi chưa gửi được */
  note?: string;
  /** Bấm liên kết trong thẻ (cửa sổ trợ lý tự đóng) */
  onNavigate?: () => void;
}

/** Thẻ APEX đính kèm, đúng như khi đã gửi; chỉ người gọi thấy */
export function CardPreview({ card, send, note, onNavigate }: Props) {
  const { can } = useCan();
  const { project, item } = richOfCard(card);
  if (!project && !item) return null;
  return (
    <div className="flex w-72 max-w-full flex-col gap-1.5">
      <div onClick={(e) => (e.target as Element).closest('a') && onNavigate?.()}>
        {project && <ProjectCard project={project} canOpen={can('project:read')} />}
        {item && <ItemCard item={item} canOpen={can(CHAT_ITEM_KINDS[item.kind].permission)} />}
      </div>
      {send && (
        <>
          {send.state !== 'sent' && <p className="text-xs text-slate-500">{send.warning}</p>}
          <Button
            variant={send.state === 'sent' ? 'outline' : 'primary'}
            icon={send.state === 'sent' ? <Check size={14} aria-hidden /> : <Send size={14} aria-hidden />}
            loading={send.state === 'sending'}
            disabled={!!send.state}
            onClick={send.onSend}
          >
            {send.state === 'sent' ? 'Đã gửi' : send.label}
          </Button>
        </>
      )}
      {note && <p className="text-xs text-slate-500">{note}</p>}
    </div>
  );
}
