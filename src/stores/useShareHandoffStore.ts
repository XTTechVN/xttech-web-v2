import { create } from 'zustand';

interface ShareHandoffState {
  /** Tệp đã đọc từ lần chia sẻ, chờ ô soạn của đúng cuộc trò chuyện nhận */
  handoff: { conversationId: number; files: File[] } | null;
  put: (conversationId: number, files: File[]) => void;
  /** Lấy tệp của cuộc này và bỏ khỏi kho (chỉ lấy được một lần); null nếu không có */
  take: (conversationId: number) => File[] | null;
  clear: () => void;
}

export const useShareHandoffStore = create<ShareHandoffState>()((set, get) => ({
  handoff: null,
  put: (conversationId, files) => set({ handoff: { conversationId, files } }),
  take: (conversationId) => {
    const { handoff } = get();
    if (handoff?.conversationId !== conversationId) return null;
    set({ handoff: null });
    return handoff.files;
  },
  clear: () => set({ handoff: null }),
}));
