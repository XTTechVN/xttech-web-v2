'use client';

import { ASSISTANT_NAME } from '@/config/assistant';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import { useCan } from '@/hooks/use-can';
import { useStudioBridge } from '@/stores/useStudioBridge';
import { ApexMark } from './apex-mark';

/** Nút "Hỏi APEX" ở đầu Studio: chỉ hiện khi Studio đã đăng ký cầu nối và người dùng dùng được trợ lý */
export function StudioApexButton() {
  const { can } = useCan();
  const { status } = useAssistantStatus();
  const ready = useStudioBridge((s) => !!s.host);
  const open = useStudioBridge((s) => s.panelOpen);
  const setPanelOpen = useStudioBridge((s) => s.setPanelOpen);
  if (!ready || !status || !can('assistant:use')) return null;
  return (
    <button
      type="button"
      data-apex
      aria-expanded={open}
      onClick={() => setPanelOpen(!open)}
      className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
    >
      <ApexMark ring={false} />
      <span className="hidden sm:inline">{`Hỏi ${ASSISTANT_NAME}`}</span>
    </button>
  );
}
