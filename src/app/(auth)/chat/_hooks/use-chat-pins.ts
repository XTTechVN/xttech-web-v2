import { useState } from 'react';

const storageKey = (meId: string) => `xt-chat-pins:${meId}`;

const read = (meId: string): number[] => {
  if (typeof window === 'undefined') return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey(meId)) ?? '[]');
    return Array.isArray(value) ? value.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
};

/** Cuộc trò chuyện đã ghim: lưu theo từng người ở trình duyệt này (chưa đồng bộ giữa các máy) */
export function useChatPins(meId: string) {
  const [pins, setPins] = useState<number[]>(() => read(meId));

  const toggle = (conversationId: number) => {
    const next = pins.includes(conversationId) ? pins.filter((id) => id !== conversationId) : [conversationId, ...pins];
    setPins(next);
    try {
      window.localStorage.setItem(storageKey(meId), JSON.stringify(next));
    } catch {
      // bộ nhớ trình duyệt đầy hoặc bị chặn: vẫn ghim được trong phiên này
    }
  };

  return { pins, toggle };
}
