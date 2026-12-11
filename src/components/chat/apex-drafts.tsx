'use client';

import { DraftCard } from '@/components/assistant/draft-card';
import { useApexDrafts } from '@/hooks/use-apex-drafts';
import type { AssistantDraft, ChatApexTurn } from '@/types';

// Thẻ trong Tin nhắn không có trang nào để đóng khi bấm liên kết
const stay = () => undefined;

/** Thẻ xác nhận đầy đủ, chỉ hiện cho người gọi. `live`: thẻ từ luồng đang chạy */
export function ApexDrafts({ turn, live }: { turn: ChatApexTurn | null; live?: AssistantDraft[] }) {
  const { drafts, draftActions, runDraftAction, loading, failed } = useApexDrafts(turn, live);
  if (loading) return <p className="text-xs text-slate-500">Đang tải thẻ xác nhận…</p>;
  if (failed && drafts.length === 0) return <p className="text-xs text-slate-500">Không tải được thẻ xác nhận, hãy mở lại cuộc trò chuyện.</p>;
  return (
    <>
      {drafts.map((draft) => (
        <div key={draft.id} className="w-full">
          <DraftCard draft={draft} action={draftActions[draft.id]} onAction={(id, action) => void runDraftAction(id, action)} onNavigate={stay} />
        </div>
      ))}
    </>
  );
}
