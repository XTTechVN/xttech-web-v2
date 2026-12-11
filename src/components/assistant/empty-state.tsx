import { Sparkles } from 'lucide-react';
import { ASSISTANT_CAPABILITY_MAP, ASSISTANT_GUIDE_SUGGESTION, ASSISTANT_NAME } from '@/config/assistant';
import type { AssistantCapability } from '@/types';

interface Props {
  capabilities: AssistantCapability[];
  disabled: boolean;
  onPick: (text: string) => void;
}

const MAX_SUGGESTIONS = 6;

/** Gợi ý theo đúng những việc người dùng được phép làm */
export function AssistantEmptyState({ capabilities, disabled, onPick }: Props) {
  const all = capabilities.flatMap((c) => ASSISTANT_CAPABILITY_MAP[c.key]?.suggestions ?? []);
  const step = Math.ceil(all.length / MAX_SUGGESTIONS) || 1; // lấy rải đều để module nào cũng có mặt
  const suggestions = [...all.filter((_, index) => index % step === 0), ASSISTANT_GUIDE_SUGGESTION];

  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles size={22} aria-hidden />
      </span>
      <div>
        <p className="font-heading text-base font-semibold text-slate-900">Chào bạn, mình là {ASSISTANT_NAME}</p>
        <p className="mt-1 text-sm text-slate-600">Hỏi cách dùng phần mềm, tra cứu hoặc nhờ soạn phiếu.</p>
      </div>
      <div className="flex w-full flex-col gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onPick(suggestion)}
            className="min-h-11 cursor-pointer rounded-control border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-10 md:hover:border-primary/40 md:hover:bg-primary/5"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
