import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getChatPresence } from '@/actions/chat';

const PRESENCE_KEY = ['chat', 'presence'] as const;
const REFRESH_MS = 30_000;
const NONE = new Set<string>();

/** Người có chung cuộc trò chuyện đang mở chat (máy chủ giữ trạng thái theo WebSocket), làm mới mỗi 30 giây */
export function useChatPresence(): Set<string> {
  const query = useQuery({ queryKey: PRESENCE_KEY, queryFn: getChatPresence, refetchInterval: REFRESH_MS });
  return useMemo(() => (query.data ? new Set(query.data.online) : NONE), [query.data]);
}
