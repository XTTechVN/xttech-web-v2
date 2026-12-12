'use client';

import { Brain } from 'lucide-react';
import { Select } from '@/components-remake';
import { ASSISTANT_THINKING_DEFAULT_NOTE, ASSISTANT_THINKING_LEVEL_MAP } from '@/config/assistant';
import type { AssistantThinking } from '@/hooks/use-assistant-thinking';

interface Props {
  thinking: AssistantThinking;
  disabled?: boolean;
}

// Viên chọn mức suy nghĩ trong thanh công cụ của khung soạn: từ 768px menu mở lên trên, điện thoại mở ngăn kéo từ đáy
export function ThinkingPicker({ thinking, disabled }: Props) {
  const { levels, defaultLevel, requested, choose } = thinking;
  if (!levels.length) return null;

  const options = levels.map((level) => {
    // Máy chủ mới hơn có thể trả mức mà bản giao diện này chưa biết: hiện nguyên mã
    const { label, note } = ASSISTANT_THINKING_LEVEL_MAP[level] ?? { label: level };
    const hint = [level === defaultLevel && ASSISTANT_THINKING_DEFAULT_NOTE, note].filter(Boolean).join(' · ');
    return { value: level, label, hint: hint || undefined };
  });

  return (
    <div className="relative w-32" title="Mức suy nghĩ của APEX">
      <Brain aria-hidden size={14} className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-primary" />
      <Select
        label="Mức suy nghĩ"
        labelClassName="sr-only"
        triggerClassName="gap-1 rounded-full! pl-8 pr-2.5 text-xs font-medium md:h-8"
        menuMinWidth={260}
        value={requested ?? defaultLevel ?? ''}
        options={options}
        onChange={choose}
        disabled={disabled}
      />
    </div>
  );
}
