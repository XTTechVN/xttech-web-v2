// Phần APEX dùng khi Studio đang mở: gói bản đang vẽ để gửi, áp thiết kế nhận về
import toast from 'react-hot-toast';
import { APEX_STUDIO_CLOSED_NOTE, APEX_STUDIO_MAX_CONFIG_BYTES, APEX_STUDIO_TOO_LARGE_NOTE } from '@/config/assistant';
import { useStudioBridge } from '@/stores/useStudioBridge';
import type { AssistantStudioContext, AssistantStudioDesign, AssistantStudioDesignEntry } from '@/types';

/** Bản đang vẽ của đúng dự án đang gửi; quá lớn thì bỏ và báo người dùng */
export function studioContextFor(projectId: number | undefined): AssistantStudioContext | undefined {
  const { host } = useStudioBridge.getState();
  if (!host || host.projectId !== projectId) return undefined;
  const context = host.snapshot();
  if (new TextEncoder().encode(JSON.stringify(context.systemConfig)).length > APEX_STUDIO_MAX_CONFIG_BYTES) {
    toast.error(APEX_STUDIO_TOO_LARGE_NOTE);
    return undefined;
  }
  return context;
}

export function applyStudioDesign(design: AssistantStudioDesign, force = false): AssistantStudioDesignEntry {
  const { host } = useStudioBridge.getState();
  if (!host) return { design, status: 'closed', message: APEX_STUDIO_CLOSED_NOTE };
  return { design, ...host.apply(design, force) };
}
