import type { ChatConversation } from '@/types';

// Khóa truy vấn dùng chung giữa trang /chat và thanh đầu (cùng một bộ nhớ đệm)
export const CONVERSATIONS_KEY = ['chat', 'conversations'] as const;
export const KEYS_KEY = ['chat', 'keys'] as const;

/** Tên hiển thị: tên nhóm, hoặc tên người còn lại của cuộc 1-1 */
export const titleOf = (conv: Pick<ChatConversation, 'kind' | 'name' | 'peer'>): string =>
  conv.kind === 'direct' ? conv.peer?.fullName || 'Người dùng' : conv.name || (conv.kind === 'guest' ? 'Phòng khách' : 'Nhóm chat');

export const avatarOf = (conv: Pick<ChatConversation, 'kind' | 'peer' | 'avatar'>): string | null => (conv.kind === 'direct' ? (conv.peer?.avatar ?? null) : conv.avatar);

/** Nhóm có ít nhất bấy nhiêu người (cả mình); khớp MIN_GROUP_MEMBERS ở máy chủ */
export const MIN_GROUP_MEMBERS = 3;

/** Số thành viên của nhóm, tính cả mình */
export const memberCountOf = (conv: Pick<ChatConversation, 'members'>): number => conv.members.length + 1;
