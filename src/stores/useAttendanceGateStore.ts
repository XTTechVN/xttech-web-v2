import { create } from 'zustand';

interface AttendanceGateStore {
  /** Người dùng đang tự mở form chấm công: form bắt buộc chờ, tránh hai camera cùng lúc */
  manualOpen: boolean;
  setManualOpen: (open: boolean) => void;
}

export const useAttendanceGateStore = create<AttendanceGateStore>((set) => ({
  manualOpen: false,
  setManualOpen: (manualOpen) => set({ manualOpen }),
}));
