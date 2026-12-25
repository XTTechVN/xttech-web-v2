// Cầu nối giữa Door Studio đang mở và cửa sổ APEX (hai cây component khác nhau)
import { create } from 'zustand';
import type { AssistantStudioContext, AssistantStudioDesign, AssistantStudioDesignStatus } from '@/types';

export interface StudioApplyResult {
  status: Extract<AssistantStudioDesignStatus, 'applied' | 'mismatch' | 'closed' | 'rejected'>;
  message?: string;
}

/** `needs_confirm`: đã sửa thêm sau khi áp, hoàn tác sẽ mất phần đó */
export type StudioUndoResult = 'undone' | 'needs_confirm' | 'closed';

export interface StudioHost {
  projectId: number;
  snapshot: () => AssistantStudioContext;
  /** `force`: người dùng đã đồng ý áp dù bản vẽ đã đổi từ lúc gửi */
  apply: (design: AssistantStudioDesign, force: boolean) => StudioApplyResult;
  undo: (designId: string, force: boolean) => StudioUndoResult;
}

interface StudioBridgeState {
  host: StudioHost | null;
  panelOpen: boolean;
  attach: (host: StudioHost) => void;
  detach: (host: StudioHost) => void;
  setPanelOpen: (open: boolean) => void;
}

export const useStudioBridge = create<StudioBridgeState>((set) => ({
  host: null,
  panelOpen: false,
  attach: (host) => set({ host }),
  detach: (host) => set((state) => (state.host === host ? { host: null, panelOpen: false } : state)),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
}));
