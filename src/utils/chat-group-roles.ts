import type { ChatConversation, ChatGroupRole } from '@/types';

export const ROLE_LABEL: Record<ChatGroupRole, string> = { owner: 'Trưởng nhóm', deputy: 'Phó nhóm', member: 'Thành viên' };

export const roleOf = (conversation: ChatConversation, userId: string, meId: string): ChatGroupRole =>
  userId === meId ? (conversation.myRole ?? 'member') : (conversation.roles[userId] ?? 'member');

export interface MemberActions {
  remove: boolean;
  setDeputy: boolean;
  unsetDeputy: boolean;
  transfer: boolean;
}

/** Hành động mình làm được với một thành viên khác; khớp luật ở máy chủ (`chat_group_roles.py`), máy chủ vẫn là nơi quyết định */
export function memberActions(myRole: ChatGroupRole | null, target: ChatGroupRole): MemberActions {
  const owner = myRole === 'owner';
  const manager = owner || myRole === 'deputy';
  return {
    remove: owner || (manager && target === 'member'),
    setDeputy: manager && target === 'member',
    unsetDeputy: owner && target === 'deputy',
    transfer: owner,
  };
}
