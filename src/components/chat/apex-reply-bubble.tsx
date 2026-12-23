'use client';

import { AssistantMarkdown } from '@/components/assistant/assistant-markdown';
import { ResultTable } from '@/components/assistant/result-table';
import { ASSISTANT_DRAFT_FALLBACK, ASSISTANT_DRAFT_KIND_MAP, ASSISTANT_NAME, ASSISTANT_TABLE_GONE } from '@/config/assistant';
import { useApexCallStore } from '@/stores/useApexCallStore';
import type { AssistantDraftKind, ChatApexView, ChatMessageView } from '@/types';
import { cardSendKey } from '@/utils/chat-cards';
import { ApexDrafts } from './apex-drafts';
import { APEX_BUBBLE_CLS } from './apex-live-reply';
import { CardPreview } from './card-preview';
import type { ApexBubbleContext } from './use-apex';

const stay = () => undefined;
const draftTitle = (kind: string) => (ASSISTANT_DRAFT_KIND_MAP[kind as AssistantDraftKind] ?? ASSISTANT_DRAFT_FALLBACK).title;

interface Props {
  message: ChatMessageView;
  link: ChatApexView;
  context: ApexBubbleContext;
}

/**
 * Nội dung bong bóng câu trả lời APEX (khung, cảm xúc, menu do MessageBubble lo). Mọi người thấy chữ; thẻ xác nhận đầy đủ và
 * bảng số liệu chỉ người gọi thấy. Tin đã thu hồi vẫn giữ khung APEX.
 */
export function ApexReplyBubble({ message, link, context }: Props) {
  const tables = useApexCallStore((s) => s.tables[message.id]);
  const cards = useApexCallStore((s) => s.cards[message.id]);
  const sentCards = useApexCallStore((s) => s.sentCards);
  const isCaller = link.callerId === context.meId;
  const caller = context.callerName(link.callerId);
  const recalled = !!message.recalledAt;
  const rich = recalled ? null : message.apexRich;
  const { onSendCard, isGroup } = context;
  const hasCards = !!rich?.cardCount;
  // Người gọi tải lại trang: bảng và thẻ không còn, gộp thành một dòng ghi chú
  const lost = isCaller && ((!!rich?.tableShown && !tables?.length) || (hasCards && !cards?.length));

  return (
    <div className={APEX_BUBBLE_CLS}>
      <p className="flex items-baseline gap-1.5 text-xs leading-tight">
        <span className="apex-text font-heading font-semibold">{ASSISTANT_NAME}</span>
        <span className="truncate text-slate-500">do {isCaller ? 'bạn' : caller} gọi</span>
      </p>
      {recalled || message.text === null ? (
        <p className="text-sm italic text-slate-500">{recalled ? message.text : 'Không đọc được tin nhắn'}</p>
      ) : (
        message.text && <AssistantMarkdown text={message.text} onNavigate={stay} />
      )}
      {rich?.tableShown &&
        (isCaller && tables?.length ? (
          tables.map((table) => (
            <div key={table.id} className="w-full">
              <ResultTable table={table} onNavigate={stay} />
            </div>
          ))
        ) : (
          !isCaller && <p className="text-xs text-slate-500">Bảng số liệu chỉ hiện cho {caller}.</p>
        ))}
      {hasCards && !isCaller && <p className="text-xs text-slate-500">Thẻ đính kèm chỉ hiện cho {caller}.</p>}
      {!recalled &&
        isCaller &&
        cards?.map((card) => (
          <CardPreview
            key={card.id}
            card={card}
            send={
              onSendCard && {
                label: isGroup ? 'Gửi vào nhóm' : 'Gửi',
                warning: isGroup ? 'Cả nhóm sẽ thấy nội dung thẻ sau khi gửi.' : 'Người trong cuộc trò chuyện sẽ thấy nội dung thẻ sau khi gửi.',
                state: sentCards[cardSendKey(message.id, card.id)],
                onSend: () => onSendCard(message.id, card),
              }
            }
          />
        ))}
      {lost && <p className="text-xs text-slate-500">{ASSISTANT_TABLE_GONE}</p>}
      {rich && rich.drafts.length > 0 &&
        (isCaller && link.turn ? (
          <ApexDrafts turn={link.turn} />
        ) : (
          <ul className="flex flex-col gap-1 text-xs text-slate-600">
            {rich.drafts.map((draft, index) => (
              <li key={index}>
                Thẻ xác nhận: {draftTitle(draft.kind)} · chỉ {isCaller ? 'bạn' : caller} xác nhận được
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
