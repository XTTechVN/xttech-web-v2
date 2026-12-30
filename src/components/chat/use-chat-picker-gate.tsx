'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyChatKeys } from '@/actions/chat';
import { ChatUnlockPanel } from '@/components/app-header/chat-unlock-panel';
import { useCan } from '@/hooks/use-can';
import { useAuthStore } from '@/stores';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { KEYS_KEY } from '@/utils/chat-conversation';
import { loadConversations, restoreChatKey } from '@/utils/chat-decrypt';
import type { ChatConversationView } from '@/types';

const NO_CONVERSATIONS: ChatConversationView[] = [];

const note = (text: string) => <p className="py-8 text-center text-sm text-slate-500">{text}</p>;

/**
 * Cho ngăn chọn cuộc trò chuyện mở ngoài trang /chat: khôi phục khóa, tải danh sách.
 * `gate` khác undefined (đang tải, lỗi, chưa nhập mã) thì hiện nó thay cho danh sách.
 */
export function useChatPickerGate() {
  const { can } = useCan();
  const meId = useAuthStore((s) => s.user?.id) ?? '';
  const queryClient = useQueryClient();
  const privateKey = useChatKeysStore((s) => s.privateKey);
  const publicKey = useChatKeysStore((s) => s.publicKey);
  const [restored, setRestored] = useState(() => !!useChatKeysStore.getState().privateKey);

  useEffect(() => {
    if (restored || !meId) return;
    let alive = true;
    void restoreChatKey(meId).finally(() => alive && setRestored(true));
    return () => {
      alive = false;
    };
  }, [restored, meId]);

  const keysQuery = useQuery({ queryKey: KEYS_KEY, queryFn: getMyChatKeys, staleTime: Infinity });
  const keys = keysQuery.data ?? null;
  const ready = restored && !!keys && !!privateKey && publicKey === keys.publicKey;
  // Đứng dưới ['chat', 'conversations'], cùng khóa với hộp tin nhắn ở thanh đầu
  const list = useQuery({ queryKey: ['chat', 'conversations', 'menu'], queryFn: () => loadConversations(meId), enabled: ready, refetchOnMount: 'always' });

  const onUnlocked = () => {
    queryClient.setQueryData(KEYS_KEY, undefined);
    void queryClient.invalidateQueries({ queryKey: KEYS_KEY });
    void queryClient.invalidateQueries({ queryKey: ['chat', 'conversations'] });
  };

  const failed = keysQuery.isError || list.isError;
  const gate = failed ? (
    <p className="py-8 text-center text-sm text-slate-600">
      Không tải được dữ liệu.{' '}
      <button type="button" onClick={() => void (keysQuery.isError ? keysQuery.refetch() : list.refetch())} className="min-h-11 font-medium text-primary underline">
        Thử lại
      </button>
    </p>
  ) : !restored || keysQuery.isPending ? (
    note('Đang tải...')
  ) : !ready ? (
    <ChatUnlockPanel userId={meId} keys={keys} canSetup={can('chat:create')} onDone={onUnlocked} />
  ) : list.isPending ? (
    note('Đang tải...')
  ) : undefined;

  return { meId, conversations: list.data ?? NO_CONVERSATIONS, gate };
}
