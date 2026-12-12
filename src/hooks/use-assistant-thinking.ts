// Mức suy nghĩ người dùng chọn cho trợ lý, nhớ trên thiết bị theo từng tài khoản
import { useState } from 'react';
import { ASSISTANT_THINKING_STORAGE_KEY } from '@/config/assistant';
import type { AssistantStatus } from '@/types';

const readStored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export function useAssistantThinking(userKey: string, { thinkingLevels = [], defaultThinkingLevel }: AssistantStatus) {
  const storageKey = `${ASSISTANT_THINKING_STORAGE_KEY}:${userKey}`;
  const [stored, setStored] = useState(() => readStored(storageKey));
  // Chưa chọn, hoặc mức đã lưu không còn trong danh sách: không gửi, máy chủ tự dùng mặc định
  const requested = thinkingLevels.find((level) => level === stored);

  const choose = (level: string) => {
    try {
      localStorage.setItem(storageKey, level);
    } catch {
      // trình duyệt chặn lưu trữ: chỉ nhớ trong phiên này
    }
    setStored(level);
  };

  return { levels: thinkingLevels, defaultLevel: defaultThinkingLevel, requested, choose };
}

export type AssistantThinking = ReturnType<typeof useAssistantThinking>;
