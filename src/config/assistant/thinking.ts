// Mức suy nghĩ của APEX: nhãn hiển thị; danh sách mức dùng được do máy chủ trả theo nhà cung cấp AI đang chạy
import type { AssistantThinkingLevel } from '@/types';

export const ASSISTANT_THINKING_LEVEL_MAP: Record<AssistantThinkingLevel, { label: string; note?: string }> = {
  none: { label: 'Tắt', note: 'Không suy nghĩ, trả lời nhanh nhất' },
  minimal: { label: 'Tối thiểu' },
  low: { label: 'Thấp' },
  medium: { label: 'Vừa' },
  high: { label: 'Cao', note: 'Chậm và tốn phí hơn' },
  max: { label: 'Tối đa', note: 'Có thể chờ vài phút, tốn phí hơn' },
};

export const ASSISTANT_THINKING_DEFAULT_NOTE = 'Mặc định';

export const ASSISTANT_THINKING_STORAGE_KEY = 'xt-assistant-thinking';
