'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMyChatKeys } from '@/actions/chat';
import { Skeleton } from '@/components';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
import { useAuthStore } from '@/stores';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { loadUnlockedChatKey } from '@/utils/chat-key-storage';
import { KEYS_KEY } from '../_utils/chat-cache';
import { Messenger } from './messenger/messenger';
import { SetupCode } from './setup-code';
import { UnlockCode } from './unlock-code';

const Message = ({ text, action }: { text: string; action?: React.ReactNode }) => (
  <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
    <p className="text-sm text-slate-600">{text}</p>
    {action}
  </div>
);

// Chọn màn theo trạng thái khóa: chưa đặt mã -> đặt mã; có khóa nhưng máy này chưa mở -> nhập mã; đã mở -> khung chat
export function ChatApp() {
  const { can } = useCan();
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const privateKey = useChatKeysStore((s) => s.privateKey);
  const storedPublicKey = useChatKeysStore((s) => s.publicKey);
  const [restored, setRestored] = useState(() => !!useChatKeysStore.getState().privateKey);
  const [resetting, setResetting] = useState(false);

  // Khôi phục khóa đã mở từ IndexedDB của máy này (cùng tài khoản)
  useEffect(() => {
    if (restored || !userId) return;
    let alive = true;
    void loadUnlockedChatKey(userId).then((saved) => {
      if (!alive) return;
      if (saved) useChatKeysStore.getState().setUnlocked(saved.privateKey, saved.publicKey);
      setRestored(true);
    });
    return () => {
      alive = false;
    };
  }, [restored, userId]);

  const keysQuery = useQuery({ queryKey: KEYS_KEY, queryFn: getMyChatKeys, staleTime: Infinity });

  if (!restored || keysQuery.isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-4" aria-busy="true">
        <Skeleton className="h-64 w-full max-w-sm rounded-block" />
      </div>
    );
  }
  if (keysQuery.isError) {
    return <Message text="Không tải được dữ liệu." action={<Button variant="outline" onClick={() => keysQuery.refetch()}>Thử lại</Button>} />;
  }

  const keys = keysQuery.data;
  if (!keys) {
    if (!can('chat:create')) return <Message text="Bạn chưa được phép nhắn tin." />;
    return <SetupCode userId={userId} />;
  }
  if (resetting) return <SetupCode userId={userId} reset onCancel={() => setResetting(false)} onDone={() => setResetting(false)} />;
  if (!privateKey || storedPublicKey !== keys.publicKey) return <UnlockCode userId={userId} keys={keys} onForgot={can('chat:create') ? () => setResetting(true) : undefined} />;
  return <Messenger myPublicKey={keys.publicKey} meId={userId} />;
}
