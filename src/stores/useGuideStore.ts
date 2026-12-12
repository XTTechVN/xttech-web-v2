// Kịch bản "Chỉ cho tôi trên màn hình" đang chạy. Store nằm trong gói nạp sẵn (biểu mẫu gọi `reportGuideSubmit`): giữ thật nhỏ.
import { create } from 'zustand';
import type { AssistantTour } from '@/types';

export type GuideStatus = 'running' | 'paused' | 'missing';

/** Chỗ bong bóng hướng dẫn đang đứng, để khung nhỏ né */
export interface GuideBubble {
  top: number;
  bottom: number;
  left: number;
}

interface GuideState {
  tour: AssistantTour | null;
  /** Bắt đầu từ 0, gửi kèm câu hỏi trong `context.guide` */
  step: number;
  status: GuideStatus;
  /** Tăng mỗi lần bắt đầu hoặc làm lại để bộ chạy dựng lại từ đầu */
  run: number;
  bubble: GuideBubble | null;
  start: (tour: AssistantTour) => void;
  restart: () => void;
  halt: (status: Exclude<GuideStatus, 'running'>) => void;
  setStep: (step: number) => void;
  setBubble: (bubble: GuideBubble) => void;
  stop: () => void;
}

const fresh = { step: 0, status: 'running', bubble: null } as const;

export const useGuideStore = create<GuideState>()((set) => ({
  ...fresh,
  tour: null,
  run: 0,
  start: (tour) => set((s) => (tour.steps.length ? { ...fresh, tour, run: s.run + 1 } : s)),
  restart: () => set((s) => ({ ...fresh, run: s.run + 1 })),
  halt: (status) => set({ status, bubble: null }),
  setStep: (step) => set({ step }),
  setBubble: (bubble) =>
    set((s) => (s.bubble?.top === bubble.top && s.bubble.bottom === bubble.bottom && s.bubble.left === bubble.left ? s : { bubble })),
  stop: () => set({ ...fresh, tour: null }),
}));

/** Biểu mẫu vừa gửi thành công: kịch bản có bước cuối là nút gửi đó thì xong (đóng bằng Hủy, X thì chỉ tạm dừng) */
export function reportGuideSubmit(target: string) {
  const { tour, stop } = useGuideStore.getState();
  if (tour?.steps.at(-1)?.target === target) stop();
}
