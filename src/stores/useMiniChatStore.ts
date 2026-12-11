// Các cửa sổ chat nhanh đang có ở thanh đầu /app (chỉ trong bộ nhớ). Tối đa 3 cửa sổ mở cùng lúc; cửa sổ thu gọn thành biểu tượng xếp dần lên
import { create } from 'zustand';
import type { ChatConversationView } from '@/types';

export const MAX_EXPANDED = 3;
const MAX_CHATS = 8;

export interface MiniChat {
  conversation: ChatConversationView;
  minimized: boolean;
}

interface MiniChatState {
  /** Thứ tự cũ → mới; cái vừa mở hoặc vừa mở lại nằm cuối */
  chats: MiniChat[];
  open: (conversation: ChatConversationView) => void;
  setMinimized: (id: number, minimized: boolean) => void;
  close: (id: number) => void;
}

/** Quá MAX_EXPANDED cửa sổ đang mở thì thu gọn các cửa sổ mở lâu nhất */
const capExpanded = (chats: MiniChat[]): MiniChat[] => {
  let extra = chats.filter((c) => !c.minimized).length - MAX_EXPANDED;
  return chats.map((c) => (extra > 0 && !c.minimized ? (extra--, { ...c, minimized: true }) : c));
};

const capTotal = (chats: MiniChat[]): MiniChat[] => {
  const result = [...chats];
  while (result.length > MAX_CHATS) {
    const idx = result.findIndex((c) => c.minimized);
    result.splice(idx === -1 ? 0 : idx, 1);
  }
  return result;
};

export const useMiniChatStore = create<MiniChatState>()((set) => ({
  chats: [],
  open: (conversation) =>
    set((s) => {
      const known = s.chats.find((c) => c.conversation.id === conversation.id);
      const rest = s.chats.filter((c) => c.conversation.id !== conversation.id);
      return { chats: capTotal(capExpanded([...rest, { conversation: known?.conversation ?? conversation, minimized: false }])) };
    }),
  setMinimized: (id, minimized) =>
    set((s) => {
      const target = s.chats.find((c) => c.conversation.id === id);
      if (!target) return s;
      if (minimized) return { chats: s.chats.map((c) => (c === target ? { ...c, minimized: true } : c)) };
      return { chats: capExpanded([...s.chats.filter((c) => c !== target), { ...target, minimized: false }]) };
    }),
  close: (id) => set((s) => ({ chats: s.chats.filter((c) => c.conversation.id !== id) })),
}));
