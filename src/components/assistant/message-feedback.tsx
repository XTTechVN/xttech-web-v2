'use client';

import { useMutation } from '@tanstack/react-query';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { Chip, IconAction } from '@/components-remake';
import { updateAssistantFeedback } from '@/actions/assistant';
import { ASSISTANT_FEEDBACK_REASON_MAP } from '@/config/assistant';
import { showErrorToast } from '@/utils';
import type { AssistantFeedback, AssistantFeedbackRating, AssistantFeedbackReason } from '@/types';

interface Props {
  messageId: number;
  feedback: AssistantFeedback | null | undefined;
  onSaved: (feedback: AssistantFeedback) => void;
}

const REASONS = Object.entries(ASSISTANT_FEEDBACK_REASON_MAP) as Array<[AssistantFeedbackReason, string]>;
const ON = 'bg-primary/10 text-primary';

/** Hai nút đúng/sai dưới câu trả lời; bấm lại nút đang chọn để bỏ. Chỉ lưu đánh giá và lý do */
export function MessageFeedback({ messageId, feedback, onSaved }: Props) {
  const save = useMutation({
    mutationFn: (body: AssistantFeedback) => updateAssistantFeedback(messageId, body),
    onSuccess: onSaved,
    onError: (error) => showErrorToast(error, 'Không lưu được đánh giá'),
  });
  const rating = feedback?.rating ?? null;
  const reason = feedback?.reason ?? null;
  const rate = (next: AssistantFeedbackRating) => save.mutate({ rating: rating === next ? null : next, reason: null });

  return (
    <div className="-mt-1 flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <IconAction label="Trả lời đúng" aria-pressed={rating === 'up'} disabled={save.isPending} onClick={() => rate('up')} className={rating === 'up' ? ON : 'text-slate-400'}>
          <ThumbsUp size={16} />
        </IconAction>
        <IconAction label="Trả lời sai" aria-pressed={rating === 'down'} disabled={save.isPending} onClick={() => rate('down')} className={rating === 'down' ? ON : 'text-slate-400'}>
          <ThumbsDown size={16} />
        </IconAction>
      </div>
      {rating === 'down' && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sai ở đâu">
          {REASONS.map(([code, label]) => (
            <Chip
              key={code}
              selected={reason === code}
              disabled={save.isPending}
              onClick={() => save.mutate({ rating: 'down', reason: reason === code ? null : code })}
            >
              {label}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
