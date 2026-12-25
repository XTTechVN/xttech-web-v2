'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button, Chip } from '@/components-remake';
import { CardPreview } from '@/components/chat/card-preview';
import { CardSendDrawer } from '@/components/chat/card-send-drawer';
import { useCan } from '@/hooks/use-can';
import { useApexCallStore } from '@/stores/useApexCallStore';
import { ASSISTANT_FINISH_NOTE, ASSISTANT_MESSAGE_STATUS_NOTE, ASSISTANT_TABLE_GONE } from '@/config/assistant';
import type { AssistantDraftAction, AssistantDraftActionState } from '@/hooks/use-assistant-drafts';
import type {
  ApexBatchUndoResult,
  ApexEditUndoResult,
  AssistantCard,
  AssistantChatEntry,
  AssistantDraft,
  AssistantFeedback,
  AssistantStudioDesignEntry,
} from '@/types';
import { AssistantMarkdown } from './assistant-markdown';
import { MessageAttachments } from './attachment-view';
import { DoorBatchCard } from './door-batch-card';
import { DoorEditCard } from './door-edit-card';
import { DraftCard } from './draft-card';
import { StudioDesignCard } from './studio-design-card';
import { TourCard } from './guide';
import { MessageFeedback } from './message-feedback';
import { ResultTable } from './result-table';
import { ToolProgress } from './tool-progress';

interface Props {
  entry: AssistantChatEntry;
  /** Đang có luồng chạy trong cửa sổ này */
  isStreaming: boolean;
  draftActions: Record<string, AssistantDraftActionState>;
  onDraftAction: (draftId: string, action: AssistantDraftAction) => void;
  onRetry: (entry: AssistantChatEntry) => void;
  onRated: (key: string, feedback: AssistantFeedback) => void;
  onBatchUndone: (batchId: string, result: ApexBatchUndoResult) => void;
  onEditUndone: (editId: string, result: ApexEditUndoResult) => void;
  onNavigate: () => void;
  onStudioDesign: (entry: AssistantStudioDesignEntry) => void;
  onContinueDraft?: (draft: AssistantDraft) => void;
  /** Chỉ truyền cho tin cuối khi người dùng gửi được: không có thì không hiện chip chọn nhanh */
  onChoose?: (text: string) => void;
}

export function AssistantMessageItem({ entry, isStreaming, draftActions, onDraftAction, onRetry, onRated, onBatchUndone, onEditUndone, onNavigate, onStudioDesign, onContinueDraft, onChoose }: Props) {
  const { can } = useCan();
  const [sending, setSending] = useState<AssistantCard | null>(null);
  // Giữ ở store: đóng cửa sổ trợ lý rồi mở lại vẫn còn "Đã gửi"
  const sentCards = useApexCallStore((s) => s.sentCards);
  const setCardState = useApexCallStore((s) => s.setCardState);
  const sentKey = (cardId: string) => `private:${entry.key}:${cardId}`;
  const canSendCard = can('chat:read') && can('chat:create');

  if (entry.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[85%] flex-col gap-2 rounded-block bg-primary px-3 py-2 text-sm text-white">
          {entry.attachments && <MessageAttachments attachments={entry.attachments} />}
          {entry.content && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.content}</p>}
        </div>
      </div>
    );
  }

  // `streaming` lấy từ lịch sử (không phải luồng của cửa sổ này) thì chỉ ghi chú, không quay vòng chờ
  const live = entry.status === 'streaming' && !!entry.retry;
  const note =
    entry.errorMessage ||
    (!live && ASSISTANT_MESSAGE_STATUS_NOTE[entry.status]) ||
    (entry.finishReason && ASSISTANT_FINISH_NOTE[entry.finishReason]) ||
    '';
  const canRetry = !!entry.retry && (entry.status === 'error' || entry.status === 'cancelled') && !isStreaming;
  // Chỉ chấm được câu trả lời đã xong, đúng như máy chủ
  const rateable = entry.status === 'ok' || entry.status === 'blocked';

  return (
    <div className="flex flex-col items-start gap-2">
      {(entry.content || live || note) && (
        <div className="flex max-w-[92%] flex-col gap-2 rounded-block border border-slate-200/80 bg-white px-3 py-2">
          {entry.content && <AssistantMarkdown text={entry.content} onNavigate={onNavigate} />}
          {live && (entry.runningTool || !entry.content) && <ToolProgress tool={entry.runningTool} />}
          {note && <p className={entry.status === 'error' ? 'text-sm text-red-600' : 'text-xs text-slate-500'}>{note}</p>}
        </div>
      )}
      {canRetry && (
        <Button variant="outline" icon={<RotateCcw size={14} />} onClick={() => onRetry(entry)}>
          Thử lại
        </Button>
      )}
      {entry.tours.map((tour) => (
        <TourCard key={tour.id} tour={tour} onStart={onNavigate} />
      ))}
      {entry.tables.map((table) => (
        <div key={table.id} className="w-full">
          <ResultTable table={table} onNavigate={onNavigate} />
        </div>
      ))}
      {entry.cards?.map((card) => (
        <CardPreview
          key={card.id}
          card={card}
          onNavigate={onNavigate}
          send={
            canSendCard
              ? { label: 'Gửi vào cuộc trò chuyện…', warning: 'Chỉ bạn thấy thẻ này.', state: sentCards[sentKey(card.id)], onSend: () => setSending(card) }
              : undefined
          }
        />
      ))}
      {sending && <CardSendDrawer card={sending} onClose={() => setSending(null)} onSent={() => setCardState(sentKey(sending.id), 'sent')} />}
      {entry.hasTable && <p className="text-xs text-slate-500">{ASSISTANT_TABLE_GONE}</p>}
      {entry.doorBatches.map((batch) => (
        <div key={batch.batchId} className="w-full">
          <DoorBatchCard batch={batch} onUndone={onBatchUndone} onNavigate={onNavigate} />
        </div>
      ))}
      {entry.doorEdits.map((edit) => (
        <div key={edit.editId} className="w-full">
          <DoorEditCard edit={edit} onUndone={onEditUndone} onNavigate={onNavigate} />
        </div>
      ))}
      {entry.studioDesigns?.map((item) => (
        <div key={item.design.designId} className="w-full">
          <StudioDesignCard entry={item} onChange={onStudioDesign} />
        </div>
      ))}
      {entry.drafts.map((draft) => (
        <div key={draft.id} className="w-full">
          <DraftCard draft={draft} action={draftActions[draft.id]} onAction={onDraftAction} onNavigate={onNavigate} onContinue={onContinueDraft} />
        </div>
      ))}
      {onChoose && !isStreaming && entry.status === 'ok' && entry.choices.length > 0 && (
        <div className="flex max-w-full flex-wrap gap-2" role="group" aria-label="Gợi ý trả lời nhanh">
          {entry.choices.map((choice) => (
            <Chip key={choice} className="min-h-11 !whitespace-normal py-2 text-left" aria-label={`Trả lời: ${choice}`} onClick={() => onChoose(choice)}>
              {choice}
            </Chip>
          ))}
        </div>
      )}
      {rateable && entry.messageId !== undefined && (
        <MessageFeedback messageId={entry.messageId} feedback={entry.feedback} onSaved={(feedback) => onRated(entry.key, feedback)} />
      )}
    </div>
  );
}
