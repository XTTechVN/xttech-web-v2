import { create } from 'zustand';
import { getMe } from '@/actions';
import type { Me, MeRole } from '@/types';
import { isIosApp } from '@/utils/platform';

type MeStatus = 'idle' | 'loading' | 'ready' | 'error';

// Chỉ dùng ở môi trường dev: ghi đè quyền của người đang đăng nhập để xem giao diện theo vai trò khác (xem components/dev)
export interface MeOverride {
  key: string;
  permissions: Me['permissions'];
  roles: MeRole[];
}

interface MeState {
  me: Me | null;
  realMe: Me | null;
  override: MeOverride | null;
  status: MeStatus;
  /** userId đã đóng lớp chào mừng trong phiên này: tải lại /me không làm nó hiện lại */
  trialWelcomeDismissedFor: string | null;
  dismissTrialWelcome: (userId: string) => void;
  /** Popup thông tin doanh nghiệp: userId đã lưu trong phiên, để /me cũ còn trong store không làm popup bật lại */
  businessInfoResolvedKey: string | null;
  /** userId đã bấm "Bỏ qua lần này" khi hệ thống lỗi */
  businessInfoSkippedFor: string | null;
  /** `userId:requiredAt` đã bấm "Để sau": phòng khi không ghi được localStorage */
  businessInfoSnoozedKey: string | null;
  resolveBusinessInfo: (userId: string) => void;
  skipBusinessInfo: (userId: string) => void;
  snoozeBusinessInfo: (key: string) => void;
  load: () => Promise<void>;
  setOverride: (override: MeOverride | null) => void;
  clear: () => void;
}

const applyOverride = (me: Me, o: MeOverride | null): Me =>
  o ? { ...me, permissions: o.permissions, roles: o.roles, isPlatformAdmin: false } : me;

// Không lưu xuống storage: quyền luôn lấy mới từ backend mỗi trang (README 2.9)
export const useMeStore = create<MeState>((set, get) => ({
  me: null,
  realMe: null,
  override: null,
  status: 'idle',
  trialWelcomeDismissedFor: null,
  dismissTrialWelcome: (userId) => set({ trialWelcomeDismissedFor: userId }),
  businessInfoResolvedKey: null,
  businessInfoSkippedFor: null,
  businessInfoSnoozedKey: null,
  resolveBusinessInfo: (userId) => set({ businessInfoResolvedKey: userId }),
  skipBusinessInfo: (userId) => set({ businessInfoSkippedFor: userId }),
  snoozeBusinessInfo: (businessInfoSnoozedKey) => set({ businessInfoSnoozedKey }),
  load: async () => {
    // giữ dữ liệu cũ trong lúc tải lại để menu không nháy
    set({ status: get().me ? 'ready' : 'loading' });
    try {
      const data = await getMe();
      // App iOS: không hiện lớp chào mừng gói dùng thử (có lời mời nâng cấp). Bỏ ở dữ liệu để popup khác không chờ nó.
      const realMe = isIosApp() ? { ...data, trialWelcome: null } : data;
      set({ realMe, me: applyOverride(realMe, get().override), status: 'ready' });
    } catch {
      set({ status: get().me ? 'ready' : 'error' });
    }
  },
  setOverride: (override) => set((s) => ({ override, me: s.realMe ? applyOverride(s.realMe, override) : s.me })),
  clear: () =>
    set({
      me: null,
      realMe: null,
      override: null,
      status: 'idle',
      trialWelcomeDismissedFor: null,
      businessInfoResolvedKey: null,
      businessInfoSkippedFor: null,
      businessInfoSnoozedKey: null,
    }),
}));
