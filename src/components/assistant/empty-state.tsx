import { usePathname } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { ASSISTANT_CAPABILITY_MAP, ASSISTANT_GUIDE_SUGGESTION, ASSISTANT_NAME } from '@/config/assistant';
import { projectIdFromPath } from '@/utils/project-doors';
import type { AssistantCapability } from '@/types';
import { ApexMark } from './apex-mark';

interface Props {
  capabilities: AssistantCapability[];
  disabled: boolean;
  onPick: (text: string) => void;
}

const MAX_SUGGESTIONS = 6;

/** Gợi ý theo đúng những việc người dùng được phép làm */
export function AssistantEmptyState({ capabilities, disabled, onPick }: Props) {
  const inProject = projectIdFromPath(usePathname()) !== undefined;
  // Việc ghi thẳng cần dự án đang mở: ở trang khác thì không gợi ý
  const usable = capabilities.filter((c) => c.kind !== 'action' || inProject);
  const all = usable.flatMap((c) => ASSISTANT_CAPABILITY_MAP[c.key]?.suggestions ?? []);
  const step = Math.ceil(all.length / MAX_SUGGESTIONS) || 1; // lấy rải đều để module nào cũng có mặt
  const suggestions = [...all.filter((_, index) => index % step === 0), ASSISTANT_GUIDE_SUGGESTION];

  return (
    <div className="flex flex-col items-center gap-5 pb-4 pt-8 text-center">
      <ApexMark size="lg" glow />
      <div>
        <p className="font-heading text-lg font-semibold text-slate-900">
          Chào bạn, mình là <span className="apex-text">{ASSISTANT_NAME}</span>
        </p>
        <p className="mt-1 text-sm text-slate-600">Hỏi cách dùng phần mềm, tra cứu hoặc nhờ soạn phiếu.</p>
      </div>
      <div className="flex w-full flex-col gap-2 text-left">
        <p className="text-xs font-medium text-slate-500">Gợi ý cho bạn</p>
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onPick(suggestion)}
            className="group flex min-h-11 cursor-pointer items-center gap-2 rounded-control text-left border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition active:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-10 md:hover:border-primary/40 md:hover:bg-primary/5 md:hover:text-slate-900"
          >
            <span className="min-w-0 flex-1">{suggestion}</span>
            <ArrowUpRight size={16} aria-hidden className="flex-none text-slate-400 transition group-hover:text-primary" />
          </button>
        ))}
      </div>
    </div>
  );
}
