import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ModuleTourState {
  /** Người đang xem tour; đổi tài khoản thì tour không theo sang */
  userId: string | null;
  step: number;
  start: (userId: string) => void;
  goTo: (step: number) => void;
  close: () => void;
}

// Lưu theo trình duyệt: tải lại trang giữa chừng thì tour mở tiếp đúng bước đang xem
export const useModuleTourStore = create<ModuleTourState>()(
  persist(
    (set) => ({
      userId: null,
      step: 0,
      start: (userId) => set({ userId, step: 0 }),
      goTo: (step) => set({ step }),
      close: () => set({ userId: null, step: 0 }),
    }),
    { name: 'xt-module-tour', partialize: ({ userId, step }) => ({ userId, step }) },
  ),
);
