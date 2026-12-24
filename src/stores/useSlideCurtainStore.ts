import { create } from 'zustand';

/** cover: màn quét vào · hold: che kín, chờ trang mới · reveal: màn quét ra */
export type CurtainPhase = 'idle' | 'cover' | 'hold' | 'reveal';

// Khớp thời lượng trong styles/slide-curtain.css (500ms + độ trễ lớp sau), cộng một nhịp vẽ dự phòng
const COVER_MS = 640;
const REVEAL_MS = 640;
const MIN_HOLD_MS = 250;
const MAX_HOLD_MS = 4000;
const POLL_MS = 50;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Giữ màn tối thiểu MIN_HOLD_MS; trang mới chưa sẵn sàng thì chờ thêm, nhưng không quá MAX_HOLD_MS
const holdUntil = async (isReady: () => boolean) => {
  const startedAt = Date.now();
  await wait(MIN_HOLD_MS);
  while (!isReady() && Date.now() - startedAt < MAX_HOLD_MS) await wait(POLL_MS);
};

interface SlideCurtainState {
  phase: CurtainPhase;
  /** Chạy trọn hiệu ứng; `onMidpoint` được gọi khi màn đã che kín. Đang chạy dở thì bỏ qua lần gọi mới. */
  triggerTransition: (onMidpoint: () => void, isReady?: () => boolean) => Promise<void>;
}

export const useSlideCurtainStore = create<SlideCurtainState>((set, get) => ({
  phase: 'idle',
  triggerTransition: async (onMidpoint, isReady = () => true) => {
    if (get().phase !== 'idle') return;
    try {
      set({ phase: 'cover' });
      await wait(COVER_MS);
      set({ phase: 'hold' });
      onMidpoint();
      await holdUntil(isReady);
      set({ phase: 'reveal' });
      await wait(REVEAL_MS);
    } finally {
      set({ phase: 'idle' });
    }
  },
}));

export const useSlideCurtain = () => {
  const isTransitioning = useSlideCurtainStore((s) => s.phase !== 'idle');
  const triggerTransition = useSlideCurtainStore((s) => s.triggerTransition);
  return { isTransitioning, triggerTransition };
};
