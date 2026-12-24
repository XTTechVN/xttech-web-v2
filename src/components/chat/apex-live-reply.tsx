'use client';

import { AssistantMarkdown } from '@/components/assistant/assistant-markdown';
import { ApexMark } from '@/components/assistant/apex-mark';
import { ResultTable } from '@/components/assistant/result-table';
import { ToolProgress } from '@/components/assistant/tool-progress';
import { APEX_MASKED_NOTICE, ASSISTANT_NAME } from '@/config/assistant';
import { useApexCallStore, type ApexRun } from '@/stores/useApexCallStore';
import { cn } from '@/utils/cn';
import { ApexDrafts } from './apex-drafts';
import { CardPreview } from './card-preview';

const stay = () => undefined;

/** Khung chung của bong bóng APEX (bên trái, viền và nền màu chủ đạo nhạt) */
export const APEX_BUBBLE_CLS = 'flex min-w-0 flex-col gap-2 rounded-control border border-primary/20 bg-primary/5 px-3.5 py-2 text-left';

/** Câu trả lời đang chạy chữ: chỉ ở máy người gọi; người khác chỉ thấy "đang trả lời…" ở dòng thông báo */
export function ApexLiveReply({ run }: { run: ApexRun }) {
  const dismiss = useApexCallStore((s) => s.dismiss);
  const { entry, phase } = run;
  const failed = phase === 'failed';
  return (
    <div className="mt-1 flex w-full items-end gap-2">
      <span className="flex w-8 flex-none justify-center">
        <ApexMark size="sm" />
      </span>
      <div className={cn(APEX_BUBBLE_CLS, 'max-w-[calc(85%-2.5rem)] md:max-w-[70%]')}>
        <p className="flex items-baseline gap-1.5 text-xs leading-tight">
          <span className="apex-text font-heading font-semibold">{ASSISTANT_NAME}</span>
          <span className="text-slate-500">{failed ? 'chưa đăng vào cuộc trò chuyện' : 'đang soạn, chỉ bạn thấy'}</span>
        </p>
        {run.masked && <p className="text-xs text-slate-500">{APEX_MASKED_NOTICE}</p>}
        {entry.content && <AssistantMarkdown text={entry.content} onNavigate={stay} />}
        {phase === 'streaming' && (entry.runningTool || !entry.content) && <ToolProgress tool={entry.runningTool} />}
        {phase === 'posting' && <p className="text-xs text-slate-500">Đang đăng vào cuộc trò chuyện…</p>}
        {entry.tables.map((table) => (
          <div key={table.id} className="w-full">
            <ResultTable table={table} onNavigate={stay} />
          </div>
        ))}
        {entry.cards?.map((card) => (
          <CardPreview key={card.id} card={card} note={failed ? 'Câu trả lời chưa đăng nên chưa gửi được thẻ.' : 'Gửi được sau khi câu trả lời đã đăng.'} />
        ))}
        {entry.drafts.length > 0 && <ApexDrafts turn={run.turn} live={entry.drafts} />}
        {failed && (
          <p role="alert" className="text-sm text-red-600">
            {entry.errorMessage || 'APEX không trả lời được.'}{' '}
            <button type="button" onClick={() => dismiss(run.callMessageId)} className="font-medium text-slate-600 underline-offset-2 hover:underline">
              Ẩn
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
