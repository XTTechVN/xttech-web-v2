'use client';

import { useEffect, useRef } from 'react';
import { TabState } from '@/components-remake';
import type { useAssistantChat } from '@/hooks/use-assistant-chat';
import type { AssistantCapability, AssistantDraft } from '@/types';
import { AssistantMessageItem } from './assistant-message';
import { AssistantEmptyState } from './empty-state';

interface Props {
  chat: ReturnType<typeof useAssistantChat>;
  capabilities: AssistantCapability[];
  canSend: boolean;
  onPick: (text: string) => void;
  onNavigate: () => void;
  onContinueDraft?: (draft: AssistantDraft) => void;
}

const STICK_DISTANCE = 80;
/** Khớp `py-3` của khung cuộn */
const TOP_PADDING = 12;

export function MessageList({ chat, capabilities, canSend, onPick, onNavigate, onContinueDraft }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const autoTopRef = useRef<number | null>(null);
  const count = chat.entries.length;
  const lastCountRef = useRef(count);
  // Câu trả lời chỉ có bảng: đọc từ đầu (số tổng nằm trên cùng). Có thẻ thì vẫn kéo tới nút xác nhận ở cuối.
  const last = chat.entries[count - 1];
  const readFromStart = !!last && last.tables.length > 0 && last.drafts.length === 0;

  // Tự kéo xuống cuối, trừ khi người dùng đang cuộn lên xem tin cũ; có tin mới thì luôn kéo xuống
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (count !== lastCountRef.current) stickRef.current = true;
    lastCountRef.current = count;
    if (!stickRef.current) return;

    let top = box.scrollHeight - box.clientHeight;
    const answer = readFromStart ? listRef.current?.lastElementChild : null;
    if (answer) {
      const answerTop = answer.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      top = Math.min(top, answerTop - TOP_PADDING);
    }
    const before = box.scrollTop;
    box.scrollTop = top;
    autoTopRef.current = box.scrollTop === before ? null : box.scrollTop;
  }, [chat.entries, count, readFromStart]);

  return (
    <div
      ref={boxRef}
      onScroll={(e) => {
        const box = e.currentTarget;
        const auto = autoTopRef.current;
        autoTopRef.current = null;
        if (box.scrollTop === auto) return; // vừa tự cuộn, không phải người dùng
        stickRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < STICK_DISTANCE;
      }}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50 px-3 py-3"
      role="log"
      aria-label="Nội dung trò chuyện"
      aria-busy={chat.isStreaming}
    >
      <TabState
        loading={chat.isLoading}
        error={chat.loadFailed}
        onRetry={() => chat.conversationId && chat.openConversation(chat.conversationId)}
        empty={false}
        emptyText=""
      >
        {count === 0 ? (
          <AssistantEmptyState capabilities={capabilities} disabled={!canSend} onPick={onPick} />
        ) : (
          <div ref={listRef} className="flex flex-col gap-3">
            {chat.entries.map((entry, index) => (
              <AssistantMessageItem
                key={entry.key}
                entry={entry}
                isStreaming={chat.isStreaming}
                draftActions={chat.draftActions}
                onDraftAction={chat.runDraftAction}
                onRetry={chat.retry}
                onRated={chat.setFeedback}
                onBatchUndone={chat.setBatchUndone}
                onEditUndone={chat.setEditUndone}
                onStudioDesign={chat.setStudioDesign}
                onContinueDraft={onContinueDraft}
                onNavigate={onNavigate}
                onChoose={canSend && index === count - 1 ? onPick : undefined}
              />
            ))}
          </div>
        )}
      </TabState>
    </div>
  );
}
