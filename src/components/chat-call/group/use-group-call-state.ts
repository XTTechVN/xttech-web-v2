'use client';

import { useQuery } from '@tanstack/react-query';
import { getChatGroupCall } from '@/actions/chat';
import { groupCallKey } from '@/hooks';

/** Cuộc gọi của một nhóm; đang có cuộc thì hỏi lại mỗi 15 giây (số người, và cuộc kết thúc mà không ai báo) */
export function useGroupCallState(conversationId: number, enabled: boolean) {
  return useQuery({
    queryKey: groupCallKey(conversationId),
    queryFn: () => getChatGroupCall(conversationId),
    enabled,
    refetchInterval: (query) => (query.state.data?.call ? 15_000 : false),
  });
}
