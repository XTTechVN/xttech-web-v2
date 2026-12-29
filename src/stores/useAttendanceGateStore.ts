import { create } from 'zustand';

/** pending: chưa biết có phải hiện form không; open: form chấm công/giải trình đang hoặc sắp mở */
export type AttendanceGateStatus = 'pending' | 'open' | 'clear';

interface AttendanceGateStore {
  /** Người dùng đang tự mở form chấm công: form bắt buộc chờ, tránh hai camera cùng lúc */
  manualOpen: boolean;
  setManualOpen: (open: boolean) => void;
  /** AttendanceGate công bố để popup khác đợi, không chồng lên nhau */
  attendance: AttendanceGateStatus;
  setAttendance: (attendance: AttendanceGateStatus) => void;
  /** Popup thông tin doanh nghiệp đang mở: AttendanceGate không tự mở cho tới khi popup đóng */
  businessGateOpen: boolean;
  setBusinessGateOpen: (open: boolean) => void;
}

export const useAttendanceGateStore = create<AttendanceGateStore>((set) => ({
  manualOpen: false,
  setManualOpen: (manualOpen) => set({ manualOpen }),
  attendance: 'pending',
  setAttendance: (attendance) => set({ attendance }),
  businessGateOpen: false,
  setBusinessGateOpen: (businessGateOpen) => set({ businessGateOpen }),
}));
