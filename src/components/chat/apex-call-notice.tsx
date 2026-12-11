'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, Square } from 'lucide-react';
import { ApexMark } from '@/components/assistant/apex-mark';
import { APEX_CALL_STATUS_MAP, ASSISTANT_NAME } from '@/config/assistant';
import { useApexCallStore } from '@/stores/useApexCallStore';
import { apexDisplayStatus, apexStaleInMs } from '@/utils/chat-apex';
import { cn } from '@/utils/cn';
import type { ChatApexView, ChatMessageView } from '@/types';
import { ApexLiveReply } from './apex-live-reply';
import type { ApexBubbleContext } from './use-apex';

interface Props {
  message: ChatMessageView;
  link: ChatApexView;
  context: ApexBubbleContext;
}

const ACTION_CLS = 'inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-primary active:bg-primary/10 md:hover:bg-primary/10';

/** Mốc giờ hiện tại, tự cập nhật đúng lúc lượt đang mở bị coi là quá hạn (máy đã tải dòng `running` không hiện "đang trả lời…" mãi) */
function useStaleClock(link: ChatApexView) {
  const [now, setNow] = useState(() => Date.now());
  const left = apexStaleInMs(link, now);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const timer = setTimeout(() => setNow(Date.now()), left + 50);
    return () => clearTimeout(timer);
  }, [left]);
  return now;
}

/** Dòng trạng thái nhỏ dưới tin gọi, chỉ hiện khi APEX đang trả lời / không trả lời được / đã dừng. Người gọi có thêm Dừng / Gọi lại và bản đang soạn */
export function ApexCallNotice({ message, link, context }: Props) {
  const now = useStaleClock(link);
  const run = useApexCallStore((s) => s.runs[link.callMessageId]);
  const stop = useApexCallStore((s) => s.stop);
  const isCaller = link.callerId === context.meId;
  // Luồng của chính máy này còn chạy thì tin theo máy này (máy chủ có thể chưa kịp báo trạng thái mới)
  const localOpen = isCaller && !!run && run.phase !== 'failed';
  const status = localOpen ? 'running' : apexDisplayStatus(link, now);
  const label = APEX_CALL_STATUS_MAP[status];
  const canRecall = isCaller && !localOpen && (status === 'failed' || status === 'cancelled') && !!context.onRecall && !message.recalledAt && message.text !== null;
  const liveReply = isCaller && run ? <ApexLiveReply run={run} /> : null;

  // Trả lời xong thì không hiện dòng trạng thái nào; bong bóng APEX tự nói lên việc đã gọi
  if (!label) return liveReply && <div className="mt-1.5">{liveReply}</div>;

  return (
    <div className="mt-1.5 flex flex-col items-center gap-1">
      <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-2 text-center text-xs text-slate-500">
        <ApexMark size="xs" spin={status === 'running' || status === 'ready' ? 'always' : 'hover'} />
        <span className={cn('font-medium', status === 'failed' ? 'text-red-600' : 'text-slate-600')}>
          {ASSISTANT_NAME} {label}
        </span>
        {localOpen && run.phase === 'streaming' && (
          <button type="button" onClick={() => stop(link.callMessageId)} className={ACTION_CLS}>
            <Square size={12} aria-hidden /> Dừng
          </button>
        )}
        {canRecall && (
          <button type="button" onClick={() => context.onRecall?.(message)} className={ACTION_CLS}>
            <RotateCcw size={12} aria-hidden /> Gọi lại
          </button>
        )}
      </p>
      {liveReply}
    </div>
  );
}
